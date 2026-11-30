// POST /api/admin/dealers/verify  { dealerId, verified: true|false }
// Admin only. Gives/removes the ✓ Verified badge on the dealer AND all their products.
import { NextResponse } from 'next/server';
import { supabaseAdmin, getRequestUser, isAdminEmail } from '@/lib/supabaseAdmin';

export async function POST(request) {
    try {
        const user = await getRequestUser(request);
        if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: 'Admin only.' }, { status: 403 });

        const { dealerId, verified } = await request.json();
        const on = verified === true;
        const { data, error } = await supabaseAdmin.from('dealers')
            .update({ verified: on, verified_at: on ? new Date().toISOString() : null })
            .eq('id', dealerId).select().single();
        if (error || !data) return NextResponse.json({ error: 'Dealer not found.' }, { status: 404 });

        const { error: pErr } = await supabaseAdmin.from('products').update({ verified: on }).eq('seller_id', dealerId);
        if (pErr) throw pErr;
        return NextResponse.json({ success: true, dealer: data });
    } catch (error) {
        console.error('Dealer verify error:', error);
        return NextResponse.json({ error: 'Could not update the badge.' }, { status: 500 });
    }
}
