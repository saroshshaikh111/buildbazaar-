'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/app/context/AuthContext';
import { useCart } from '@/app/context/CartContext';
import { authedPost } from '@/lib/apiClient';
import { supabase } from '@/lib/supabaseClient';

const h2 = { fontSize: '1.25rem', fontWeight: 800, margin: '2rem 0 0.5rem' };
const ul = { paddingLeft: '1.25rem', listStyle: 'disc' };
const a = { color: '#c2410c', fontWeight: 700, textDecoration: 'underline' };
const box = { border: '1px solid #e2e8f0', borderRadius: 16, padding: '1.25rem', margin: '1.5rem 0', background: '#fff' };
const btn = { display: 'block', width: '100%', textAlign: 'center', padding: '0.9rem', borderRadius: 12, border: 'none', color: '#fff', fontWeight: 800, fontSize: '1rem', textDecoration: 'none', cursor: 'pointer' };

export default function DeleteAccountPage() {
    const { user, loading } = useAuth();
    const { clearCart } = useCart();
    const [sure, setSure] = useState(false);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');

    const handleDelete = async () => {
        setBusy(true);
        setError('');
        try {
            await authedPost('/api/account/delete', { confirm: 'DELETE' });
            setDone(true);
            clearCart();
            await supabase.auth.signOut({ scope: 'local' });
        } catch (err) {
            setError(err.message || 'Could not delete your account. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1.25rem 7rem', color: '#0f172a', lineHeight: 1.65 }}>
            <Link href="/" style={a}>← BuildBazaar</Link>
            <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '1rem 0 0.5rem' }}>Delete your BuildBazaar account</h1>

            {done ? (
                <div style={{ ...box, background: '#f0fdf4', borderColor: '#bbf7d0' }} role="status">
                    <strong>Your account is deleted.</strong> Thank you for using BuildBazaar.
                </div>
            ) : (
                <div style={box}>
                    {loading ? <p>Loading…</p> : user ? (
                        <>
                            <p>You are signed in as <strong style={{ overflowWrap: 'anywhere' }}>{user.email || user.phone}</strong>.</p>
                            <label style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', margin: '1rem 0' }}>
                                <input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} style={{ width: 20, height: 20, marginTop: 3, flexShrink: 0 }} />
                                <span>I understand that this deletes my account for good and cannot be undone.</span>
                            </label>
                            <button type="button" onClick={handleDelete} disabled={!sure || busy} style={{ ...btn, background: '#dc2626', opacity: !sure || busy ? 0.5 : 1 }}>
                                {busy ? 'Deleting…' : 'Delete my account'}
                            </button>
                            {error && <p role="alert" style={{ color: '#b91c1c', fontWeight: 700, marginTop: '0.75rem' }}>{error}</p>}
                        </>
                    ) : (
                        <>
                            <p style={{ marginBottom: '1rem' }}>Sign in first, so we know the account is yours. If you sign in with Google, open this page again afterwards.</p>
                            <Link href="/auth?next=/delete-account" style={{ ...btn, background: '#c2410c' }}>Sign in to delete my account</Link>
                        </>
                    )}
                </div>
            )}

            <p><strong>Can&apos;t sign in?</strong> WhatsApp us on <a href="https://wa.me/918867855362?text=Please%20delete%20my%20BuildBazaar%20account" style={a}>+91 88678 55362</a> with your account email. We will check that the account is yours and delete it.</p>
            <p style={{ marginTop: '0.75rem' }}><strong>In the app:</strong> Account → Delete my account.</p>

            <h2 style={h2}>What is deleted</h2>
            <ul style={ul}>
                <li>Your login (email and password)</li>
                <li>Your name, phone, email, address, pincode, site name and GST number on past orders</li>
                <li>For dealers: shop details, products and product photos</li>
            </ul>

            <h2 style={h2}>What we keep</h2>
            <p>The items, amounts, dates and status of past orders, without your personal details. Order emails that were already sent are not removed automatically.</p>

            <h2 style={h2}>If you have an open order</h2>
            <ul style={ul}>
                <li><strong>Not sent yet:</strong> it is cancelled, and the dealer is told.</li>
                <li><strong>On the way:</strong> first tap Confirm Delivery or Report Issue on that order.</li>
                <li><strong>Dealers:</strong> first mark waiting orders Dispatched or Cancelled.</li>
            </ul>
            <p style={{ marginTop: '1.5rem' }}><Link href="/privacy" style={a}>Read our Privacy Policy</Link></p>
        </main>
    );
}
