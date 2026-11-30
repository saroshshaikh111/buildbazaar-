// POST /api/dealer/register  { shopName, phone, area, gstin? }
// Header: Authorization: Bearer <session.access_token>
// Creates/updates the caller's dealer profile. Changing the GSTIN removes the badge.
import { NextResponse } from 'next/server';
import { supabaseAdmin, getRequestUser } from '@/lib/supabaseAdmin';
import { gstinError, normalizeGstin } from '@/lib/gstin';

const clean = (v, max) => String(v || '').trim().slice(0, max);

export async function POST(request) {
    try {
        const user = await getRequestUser(request);
        if (!user) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });

        const body = await request.json();
        const shopName = clean(body.shopName, 120);
        const area = clean(body.area, 120);
        const phone = String(body.phone || '').replace(/[^\d]/g, '').slice(-10);
        const gstin = normalizeGstin(body.gstin);

        if (!shopName || !area) return NextResponse.json({ error: 'Shop name and area are required.' }, { status: 400 });
        if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
        const gErr = gstinError(gstin);
        if (gErr) return NextResponse.json({ error: gErr }, { status: 400 });

        const { data: existing } = await supabaseAdmin.from('dealers').select('gstin, verified').eq('id', user.id).maybeSingle();
        const keepBadge = existing?.verified && (existing.gstin || '') === gstin;

        const { data, error } = await supabaseAdmin.from('dealers').upsert({
            id: user.id, shop_name: shopName, phone, area, gstin: gstin || null,
            verified: !!keepBadge, verified_at: keepBadge ? undefined : null,
        }).select().single();
        if (error) throw error;

        if (existing?.verified && !keepBadge) {
            await supabaseAdmin.from('products').update({ verified: false }).eq('seller_id', user.id);
        }
        // Keeps older app builds (which check warehouse_city) treating this user as a seller.
        await supabaseAdmin.auth.admin.updateUserById(user.id, {
            user_metadata: { ...user.user_metadata, business_name: shopName, warehouse_city: area },
        });
        return NextResponse.json({ success: true, dealer: data });
    } catch (error) {
        console.error('Dealer register error:', error);
        return NextResponse.json({ error: 'Could not save your shop details.' }, { status: 500 });
    }
}
