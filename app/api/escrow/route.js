// Retired: buyers now pay the dealer directly on delivery, so no platform bank details are shared.
import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({ error: 'Pay the dealer directly on delivery.' }, { status: 410 });
}
