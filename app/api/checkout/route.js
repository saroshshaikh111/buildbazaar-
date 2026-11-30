import { NextResponse } from 'next/server';
import { supabaseAdmin, getRequestUser } from '@/lib/supabaseAdmin';
import { sendOrderPlaced, sendDealerNewOrder } from '@/lib/emailService';

export async function POST(request) {
    try {
        const body = await request.json();
        const { cart, formData = {}, userId: bodyUserId } = body;

        if (!Array.isArray(cart) || cart.length === 0) {
            return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
        }

        // 1. IDENTITY: Trust only a verified Supabase session token.
        //    Web (and mobile >= 1.0.3) send `Authorization: Bearer <access_token>`.
        //    LEGACY: mobile 1.0.2 (live in Play testing) sends no token, only body.userId.
        //    We accept that temporarily so testers' checkout keeps working.
        //    TODO: once 1.0.3+ is the only build in use, return 401 when no token.
        let userId = null;
        const hasAuthHeader = !!request.headers.get('authorization');
        if (hasAuthHeader) {
            const authUser = await getRequestUser(request);
            if (!authUser) {
                return NextResponse.json({ error: 'Your session has expired. Please log in again.' }, { status: 401 });
            }
            userId = authUser.id;
        } else if (bodyUserId) {
            console.warn('Checkout without auth token (legacy mobile client).');
            userId = bodyUserId;
        }

        // 2. SECURE VALIDATION: live prices, titles and dealer come from the DB, never the client.
        const productIds = cart.map(item => item.id);
        const { data: liveProducts, error: prodError } = await supabaseAdmin
            .from('products')
            .select('id, title, "priceCurrent", seller_id')
            .in('id', productIds);

        if (prodError || !liveProducts) {
            console.error('Checkout product lookup failed:', prodError);
            return NextResponse.json({ error: 'Failed to validate catalog prices.' }, { status: 400 });
        }

        const productMap = {};
        liveProducts.forEach(p => { productMap[p.id] = p; });

        // 3. Group the cart by dealer: ONE order per dealer, so each dealer handles only their own order.
        const groups = new Map(); // seller_id (or '' for platform/demo items) -> { total, items }
        for (const item of cart) {
            const product = productMap[item.id];
            if (!product) {
                return NextResponse.json({ error: `Product ${item.id} no longer exists.` }, { status: 400 });
            }
            const qty = Number(item.quantity);
            if (!Number.isInteger(qty) || qty <= 0 || qty > 100000) {
                return NextResponse.json({ error: `Invalid quantity for ${product.title}. Must be a positive whole number.` }, { status: 400 });
            }
            const key = product.seller_id || '';
            if (!groups.has(key)) groups.set(key, { total: 0, items: [] });
            const g = groups.get(key);
            g.total += Number(product.priceCurrent) * qty;
            g.items.push({ product_id: product.id, title: product.title, quantity: qty, price: product.priceCurrent });
        }

        const created = [];
        for (const [sellerId, g] of groups) {
            // Platform fee is recorded for reporting only; buyers pay the dealer directly.
            const platformFee = Math.round(g.total * 0.03);
            const vendorPayout = g.total - platformFee;

            const { data: order, error: orderError } = await supabaseAdmin
                .from('orders')
                .insert({
                    user_id: userId,
                    seller_id: sellerId || null,
                    customer_name: formData.customerName,
                    buyer_email: formData.email || '',
                    buyer_phone: formData.phone || '',
                    shipping_address: formData.shippingAddress,
                    pincode: formData.pincode,
                    project_name: formData.projectName,
                    gstin: formData.gstin,
                    total_amount: g.total,
                    platform_fee: platformFee,
                    vendor_payout: vendorPayout,
                    delivery_date: formData.deliveryDate || null,
                    delivery_slot: formData.deliverySlot,
                    payment_method: formData.paymentMethod,
                    status: 'Processing',
                })
                .select()
                .single();

            if (orderError) {
                console.error('Checkout order insert failed:', orderError);
                await rollback(created);
                throw orderError;
            }
            created.push(order.id);

            const items = g.items.map(i => ({ ...i, order_id: order.id }));
            const { error: itemsError } = await supabaseAdmin.from('order_items').insert(items);
            if (itemsError) {
                console.error('Checkout items insert failed:', itemsError);
                await rollback(created);
                throw itemsError;
            }

            // 4. Emails: buyer confirmation + admin alert, and the dealer's new-order alert.
            const emailOrder = {
                id: order.id,
                customerName: order.customer_name,
                buyerEmail: order.buyer_email,
                buyerPhone: order.buyer_phone,
                shippingAddress: order.shipping_address,
                pincode: order.pincode,
                projectName: order.project_name,
                deliveryDate: order.delivery_date,
                deliverySlot: order.delivery_slot,
                paymentMethod: order.payment_method,
                totalAmount: g.total,
                vendorPayout,
                items,
            };
            await sendOrderPlaced(emailOrder);
            if (sellerId) {
                const { data: dealerUser } = await supabaseAdmin.auth.admin.getUserById(sellerId);
                if (dealerUser?.user?.email) await sendDealerNewOrder({ ...emailOrder, dealerEmail: dealerUser.user.email });
            }
        }

        // orderId kept for older clients (mobile 1.0.2); orderIds lists every order created.
        return NextResponse.json({ success: true, orderId: created[0], orderIds: created });
    } catch (error) {
        console.error('Checkout Secure API Error:', error);
        return NextResponse.json({ error: 'Could not place the order. Please try again.' }, { status: 500 });
    }
}

// Remove orders created earlier in a failed checkout, so no half orders are left behind.
async function rollback(orderIds) {
    if (!orderIds.length) return;
    await supabaseAdmin.from('order_items').delete().in('order_id', orderIds);
    await supabaseAdmin.from('orders').delete().in('id', orderIds);
}
