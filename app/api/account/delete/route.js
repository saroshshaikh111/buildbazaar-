// POST /api/account/delete  { confirm: 'DELETE' }
// Header: Authorization: Bearer <session.access_token>
// Permanently deletes the caller's account. Used by the app and by /delete-account.
// What is deleted and what is kept is described on /privacy and /delete-account: keep them in step.
//
// The login is removed LAST and every step can be repeated, so if something fails
// half-way the user can simply try again.
import { NextResponse } from 'next/server';
import { supabaseAdmin, getRequestUser, isAdminEmail } from '@/lib/supabaseAdmin';
import { sendDealerOrderCancelled } from '@/lib/emailService';

const BUCKET = 'product-images';
const must = ({ data, error }) => { if (error) throw error; return data; };
const refuse = (error, status) => NextResponse.json({ error }, { status });

export async function POST(request) {
    try {
        const user = await getRequestUser(request);
        if (!user) return refuse('Please log in again.', 401);
        const body = await request.json().catch(() => ({}));
        if (body?.confirm !== 'DELETE') return refuse('Please confirm that you want to delete your account.', 400);
        if (isAdminEmail(user.email)) return refuse('The admin account cannot be deleted here.', 403);

        // Both of these can be cleared by the user in the app, so nobody gets stuck.
        const bought = must(await supabaseAdmin.from('orders').select('id, status, seller_id').eq('user_id', user.id));
        if (bought.some(o => o.status === 'Dispatched')) {
            return refuse('You have an order on the way. Please tap Confirm Delivery or Report Issue on it first, then delete your account.', 409);
        }
        const toSend = must(await supabaseAdmin.from('orders').select('id').eq('seller_id', user.id).eq('status', 'Processing'));
        if (toSend.length) {
            return refuse('Your shop has orders waiting. Please mark them Dispatched or Cancelled first, then delete your account.', 409);
        }

        // 1. Buyer side: cancel what has not been sent yet, then erase personal details from every order.
        const open = bought.filter(o => o.status === 'Processing');
        if (open.length) {
            must(await supabaseAdmin.from('orders').update({ status: 'Cancelled' }).in('id', open.map(o => o.id)).eq('status', 'Processing'));
            for (const o of open) await tellDealer(o);
        }
        must(await supabaseAdmin.from('orders').update({
            user_id: null, customer_name: 'Deleted user', buyer_email: '', buyer_phone: '',
            shipping_address: 'Removed', pincode: null, project_name: null, gstin: null,
        }).eq('user_id', user.id));

        // 2. Dealer side: remove products and photos. Buyers' past orders keep the item name and price.
        const products = must(await supabaseAdmin.from('products').select('id, images').eq('seller_id', user.id));
        if (products.length) {
            const ids = products.map(p => p.id);
            must(await supabaseAdmin.from('order_items').update({ product_id: null }).in('product_id', ids));
            await removePhotos(user.id, products);
            must(await supabaseAdmin.from('products').delete().in('id', ids));
        }
        await removeFolder(user.id);
        must(await supabaseAdmin.from('orders').update({ seller_id: null }).eq('seller_id', user.id));
        must(await supabaseAdmin.from('dealers').delete().eq('id', user.id));

        // 3. The login itself.
        must(await supabaseAdmin.auth.admin.deleteUser(user.id));
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Account delete error:', error);
        return refuse('Could not delete your account. Please try again, or WhatsApp us on +91 88678 55362.', 500);
    }
}

async function tellDealer(order) {
    if (!order.seller_id) return;
    try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(order.seller_id);
        if (data?.user?.email) await sendDealerOrderCancelled({ id: order.id, dealerEmail: data.user.email });
    } catch (err) {
        console.error('Cancel notice failed:', err);
    }
}

// Older uploads sit at the top level of the bucket and are known only by the product's image URL.
// That URL is typed in by the client, so skip any photo another shop's product also uses.
async function removePhotos(userId, products) {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const ours = `${process.env.NEXT_PUBLIC_SUPABASE_URL}${marker}`;
    const paths = [];
    for (const url of new Set(products.flatMap(p => p.images || []))) {
        if (typeof url !== 'string' || !url.startsWith(ours)) continue;
        const path = decodeURIComponent(url.slice(ours.length));
        if (path.includes('/')) continue; // per-user folders are handled by removeFolder
        const others = must(await supabaseAdmin.from('products').select('id').contains('images', [url]).neq('seller_id', userId).limit(1));
        const unowned = must(await supabaseAdmin.from('products').select('id').contains('images', [url]).is('seller_id', null).limit(1));
        if (!others.length && !unowned.length) paths.push(path);
    }
    if (paths.length) must(await supabaseAdmin.storage.from(BUCKET).remove(paths));
}

// Newer uploads go into a folder named after the user.
async function removeFolder(userId) {
    for (;;) {
        const files = must(await supabaseAdmin.storage.from(BUCKET).list(userId, { limit: 100 }));
        if (!files.length) return;
        const gone = must(await supabaseAdmin.storage.from(BUCKET).remove(files.map(f => `${userId}/${f.name}`)));
        if (!gone.length) throw new Error('Could not remove product photos');
    }
}
