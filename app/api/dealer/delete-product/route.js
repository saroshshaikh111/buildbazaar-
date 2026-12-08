// POST /api/dealer/delete-product  { productId }
// Header: Authorization: Bearer <session.access_token>
// A dealer removes their own product (admin: any). Past orders keep the item name and price.
import { NextResponse } from 'next/server';
import { supabaseAdmin, getRequestUser, isAdminEmail } from '@/lib/supabaseAdmin';

export async function POST(request) {
    try {
        const user = await getRequestUser(request);
        if (!user) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });

        const { productId } = await request.json();
        if (!productId || typeof productId !== 'string') return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
        const { data: product, error } = await supabaseAdmin.from('products').select('id, seller_id').eq('id', productId).maybeSingle();
        if (error) throw error;
        if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
        if (product.seller_id !== user.id && !isAdminEmail(user.email)) {
            return NextResponse.json({ error: 'This is not your product.' }, { status: 403 });
        }

        const unlink = await supabaseAdmin.from('order_items').update({ product_id: null }).eq('product_id', product.id);
        if (unlink.error) throw unlink.error;
        const gone = await supabaseAdmin.from('products').delete().eq('id', product.id);
        if (gone.error) throw gone.error;
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Product delete error:', error);
        return NextResponse.json({ error: 'Could not remove the product. Please try again.' }, { status: 500 });
    }
}
