import Link from 'next/link';

export const metadata = {
    title: 'Help — BuildBazaar',
    description: 'How ordering, payment, delivery and returns work on BuildBazaar, and how to contact us.',
};

const h2 = { fontSize: '1.25rem', fontWeight: 800, margin: '2rem 0 0.5rem', scrollMarginTop: '1rem' };
const a = { color: '#c2410c', fontWeight: 700, textDecoration: 'underline' };

export default function HelpPage() {
    return (
        <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1.25rem 7rem', color: '#0f172a', lineHeight: 1.65 }}>
            <Link href="/" style={a}>← BuildBazaar</Link>
            <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '1rem 0 0.25rem' }}>Help</h1>

            <h2 style={h2} id="about">About us</h2>
            <p>BuildBazaar is an online marketplace for building materials in Hubballi-Dharwad. Local dealers list their products and prices. You order on the website or app, and the dealer delivers to your site.</p>

            <h2 style={h2} id="payment">Payment</h2>
            <p>You pay the dealer directly on delivery. BuildBazaar does not take your payment and adds no extra charge for buyers. Ask the dealer for the bill.</p>

            <h2 style={h2} id="delivery">Delivery</h2>
            <p>The dealer delivers to the address you give. It is usually within a day in the same city, but it depends on the dealer and the material. You can see the status on <Link href="/orders" style={a}>your Orders page</Link>.</p>

            <h2 style={h2} id="returns">Cancelling and returns</h2>
            <p>To cancel, WhatsApp us as early as you can, before the dealer sends the material.</p>
            <p style={{ marginTop: '0.75rem' }}>Check the brand, quantity and condition at your site <strong>before you accept and pay</strong>. If something is wrong, tell the dealer right there and WhatsApp us your order number and a photo. Returns after you accept are decided by the dealer, so ask before you order.</p>

            <h2 style={h2} id="contact">Contact</h2>
            <p>WhatsApp BuildBazaar on <a href="https://wa.me/918867855362" style={a}>+91 88678 55362</a>. Dealers who want to sell can <Link href="/seller" style={a}>start here</Link>.</p>
        </main>
    );
}
