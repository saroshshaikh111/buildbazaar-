import Link from 'next/link';

export const metadata = {
    title: 'Privacy Policy — BuildBazaar',
    description: 'What the BuildBazaar app and website collect, why, who sees it, and how to delete it.',
};

const h2 = { fontSize: '1.25rem', fontWeight: 800, margin: '2rem 0 0.5rem' };
const ul = { paddingLeft: '1.25rem', listStyle: 'disc' };
const a = { color: '#c2410c', fontWeight: 700, textDecoration: 'underline' };

export default function PrivacyPage() {
    return (
        <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1.25rem 7rem', color: '#0f172a', lineHeight: 1.65 }}>
            <Link href="/" style={a}>← BuildBazaar</Link>
            <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '1rem 0 0.25rem' }}>Privacy Policy</h1>
            <p style={{ color: '#475569' }}>Last updated: 8 December 2026</p>
            <p style={{ marginTop: '1rem' }}>This policy covers the BuildBazaar Android app and the website gobuildbazaar.com. BuildBazaar helps people in Hubballi-Dharwad order building materials from local dealers.</p>

            <h2 style={h2}>What we collect</h2>
            <ul style={ul}>
                <li><strong>Account:</strong> your email address and password. The password is stored in scrambled (hashed) form, so we cannot read it. If you sign in with Google on the website, we get your name, email and profile picture from Google.</li>
                <li><strong>Orders:</strong> name, phone number, email, delivery address, pincode, site name, GST number (if you give one), what you ordered and when you want it.</li>
                <li><strong>Dealers:</strong> shop name, phone number, area, GST number (if you give one), products, prices and the product photos you choose.</li>
                <li><strong>On your phone or browser:</strong> your cart, your pincode and your login are saved on your device so you don&apos;t have to enter them again.</li>
                <li><strong>Technical records:</strong> our hosting and login services keep basic records such as IP address and time of visit, to keep the service running and safe.</li>
            </ul>
            <p style={{ marginTop: '0.75rem' }}>We do not collect your GPS location, contacts or messages. We do not show ads or use advertising trackers. You pay the dealer directly, so we do not collect card or bank details from buyers.</p>

            <h2 style={h2}>Why we use it</h2>
            <p>To create your account, pass your order to the dealer, send you order emails, check dealers, help you when something goes wrong, and prevent misuse.</p>

            <h2 style={h2}>Who sees it</h2>
            <ul style={ul}>
                <li><strong>The dealer you order from</strong> sees your order details, so they can call you and deliver.</li>
                <li><strong>Everyone</strong> can see the products, prices and photos that dealers publish.</li>
                <li><strong>Companies that run our service:</strong> Supabase (database and login), Vercel (website hosting) and Resend (emails). They may store data outside India.</li>
                <li><strong>On the website only:</strong> Google (sign-in and fonts), a public pincode service that turns your pincode into a city name, and Vercel Web Analytics, which counts visits (page, the site you came from, device type and rough area) without cookies.</li>
                <li><strong>Authorities,</strong> if the law requires it.</li>
            </ul>
            <p style={{ marginTop: '0.75rem' }}>We do not sell your data.</p>

            <h2 style={h2}>How we protect it</h2>
            <p>Data is sent over an encrypted connection (HTTPS). Buyers can open only their own orders, and dealers can open only orders for their shop. The BuildBazaar admin can see orders in order to give support.</p>

            <h2 style={h2} id="delete">How long we keep it, and how to delete it</h2>
            <p>We keep your data while you have an account. You can delete your account at any time:</p>
            <ul style={ul}>
                <li><strong>In the app:</strong> Account → Delete my account.</li>
                <li><strong>On the web:</strong> <Link href="/delete-account" style={a}>gobuildbazaar.com/delete-account</Link></li>
            </ul>
            <p style={{ marginTop: '0.75rem' }}>If an order is on the way to you, or your shop has orders waiting, finish those first. Orders to you that are not sent yet are cancelled.</p>
            <p style={{ marginTop: '0.75rem' }}>Your login, shop details, products and product photos are deleted straight away. Your name, phone, email, address, pincode, site name and GST number are erased from your past orders. We keep only the items, amounts, dates and status of those orders, for our records and the dealer&apos;s. Order emails that were already sent to you, the dealer or us are not removed automatically. Message us if you want us to delete our copies.</p>

            <h2 style={h2}>Children</h2>
            <p>BuildBazaar is for adults. It is not meant for anyone under 18.</p>

            <h2 style={h2}>Questions or requests</h2>
            <p>To see, correct or delete your data, or to make a complaint, WhatsApp BuildBazaar on <a href="https://wa.me/918867855362" style={a}>+91 88678 55362</a>.</p>

            <h2 style={h2}>Changes</h2>
            <p>If we change this policy, we will update this page and the date at the top.</p>
        </main>
    );
}
