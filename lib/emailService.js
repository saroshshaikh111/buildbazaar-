import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const PLATFORM_EMAIL = 'BuildBazaar Orders <orders@gobuildbazaar.com>';
const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '';

// Escape user-supplied text before putting it into email HTML
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function sendOrderPlaced(order) {
    if (!process.env.RESEND_API_KEY) return;

    const itemsList = order.items.map(i =>
        `<tr style="border-bottom:1px solid #f1f5f9">
            <td style="padding:0.75rem;font-weight:600">${esc(i.title)}</td>
            <td style="padding:0.75rem;text-align:center">${i.quantity}</td>
            <td style="padding:0.75rem;text-align:right;font-weight:800">₹${Number(i.price * i.quantity).toLocaleString('en-IN')}</td>
        </tr>`
    ).join('');

    const promises = [];

    // Email to BUYER (only if we have their email)
    if (order.buyerEmail) {
        promises.push(resend.emails.send({
            from: PLATFORM_EMAIL,
            to: order.buyerEmail,
            subject: `Order received - #${order.id.slice(0, 8).toUpperCase()}`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
                <div style="background:#0f172a;padding:2rem;text-align:center">
                    <h1 style="color:#f97316;margin:0;font-size:1.5rem">BuildBazaar</h1>
                    <p style="color:#94a3b8;margin:0.5rem 0 0;font-size:0.85rem">ORDER RECEIVED</p>
                </div>
                <div style="padding:2rem">
                    <h2 style="color:#0f172a">Hi ${esc(order.customerName)},</h2>
                    <p style="color:#64748b">We have received your order. The dealer will call you to confirm it. Reference: <strong>#${order.id.slice(0, 8).toUpperCase()}</strong></p>
                    <table style="width:100%;border-collapse:collapse;margin:1.5rem 0;background:#f8fafc;border-radius:12px;overflow:hidden">
                        <thead><tr style="background:#0f172a;color:#fff">
                            <th style="padding:0.75rem;text-align:left;font-size:0.75rem">MATERIAL</th>
                            <th style="padding:0.75rem;text-align:center;font-size:0.75rem">QTY</th>
                            <th style="padding:0.75rem;text-align:right;font-size:0.75rem">AMOUNT</th>
                        </tr></thead>
                        <tbody>${itemsList}</tbody>
                    </table>
                    <div style="background:#f8fafc;border-radius:12px;padding:1.25rem;text-align:right;border:1px solid #e2e8f0">
                        <span style="font-size:0.8rem;color:#64748b;display:block">TOTAL PAYABLE</span>
                        <span style="font-size:2rem;font-weight:900;color:#0f172a">₹${Number(order.totalAmount).toLocaleString('en-IN')}</span>
                    </div>
                    <div style="margin-top:1.5rem;padding:1.25rem;background:#fff7ed;border-radius:12px;border:1px solid #fed7aa">
                        <p style="margin:0;font-size:0.85rem;color:#9a3412"><strong>Payment:</strong> Pay the dealer when the material reaches your site (cash or UPI). Count and check it before you pay.</p>
                    </div>
                    <p style="color:#64748b;font-size:0.85rem;margin-top:1.5rem">
                        <strong>Site:</strong> ${esc(order.projectName || 'Standard Site')}<br/>
                        <strong>Delivery By:</strong> ${order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN') : 'Flexible'}<br/>
                        <strong>Slot:</strong> ${esc(order.deliverySlot)}
                    </p>
                </div>
            </div>`
        }));
    }

    // Alert to ADMIN
    if (ADMIN_EMAIL) {
        promises.push(resend.emails.send({
            from: PLATFORM_EMAIL,
            to: ADMIN_EMAIL,
            subject: `New Order Notification - #${order.id.slice(0, 8).toUpperCase()}`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
                <div style="background:#0f172a;padding:2rem;border-radius:16px 16px 0 0;text-align:center">
                    <h1 style="color:#f97316;margin:0">New Order Received</h1>
                </div>
                <div style="padding:2rem;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px">
                    <p><strong>Order ID:</strong> #${order.id.slice(0, 8).toUpperCase()}</p>
                    <p><strong>Buyer:</strong> ${esc(order.customerName)} (${esc(order.buyerEmail || 'No email provided')})</p>
                    <p><strong>Site:</strong> ${esc(order.projectName || 'Standard Site')}</p>
                    <p><strong>Total Value:</strong> ₹${Number(order.totalAmount).toLocaleString('en-IN')}</p>
                    <p><strong>Delivery By:</strong> ${order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN') : 'TBD'} — ${esc(order.deliverySlot)}</p>
                    <div style="background:#f0fdf4;padding:1rem;border-radius:8px;border-left:4px solid #10b981;margin-top:1rem">
                        <strong>Action:</strong> Log into Vendor Hub → update status to "Dispatched" once materials leave.
                    </div>
                </div>
            </div>`
        }));
    }

    const results = await Promise.allSettled(promises);
    results.forEach((result, idx) => {
        if (result.status === 'rejected') {
            console.error(`Email Error [${idx === 0 ? 'Buyer' : 'Admin'}]:`, result.reason);
        }
    });
}

export async function sendOrderDispatched(order) {
    if (!process.env.RESEND_API_KEY || !order.buyerEmail) return;
    await resend.emails.send({
        from: PLATFORM_EMAIL,
        to: order.buyerEmail,
        subject: `Shipment Update: Your items have been dispatched - #${order.id.slice(0, 8).toUpperCase()}`,
        html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
            <div style="background:#0f172a;padding:2rem;text-align:center">
                <h1 style="color:#f97316;margin:0">Materials Dispatched</h1>
            </div>
            <div style="padding:2rem">
                <p>Hi ${esc(order.customerName)}, your materials are heading to <strong>${esc(order.projectName || 'your project site')}</strong>.</p>
                <div style="background:#ecfdf5;padding:1.25rem;border-radius:12px;border:1px solid #a7f3d0">
                    <strong>On arrival, count and check the material, pay the dealer, then tap CONFIRM DELIVERY in your BuildBazaar account. Problem? Tap Report a problem.</strong>
                </div>
            </div>
        </div>`
    });
}

export async function sendEscrowReleased(order) {
    if (!process.env.RESEND_API_KEY || !ADMIN_EMAIL) return;
    await resend.emails.send({
        from: PLATFORM_EMAIL,
        to: ADMIN_EMAIL,
        subject: `Order Delivered - #${order.id.slice(0, 8).toUpperCase()}`,
        html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
            <div style="background:#065f46;padding:2rem;border-radius:16px 16px 0 0;text-align:center">
                <h1 style="color:#fff;margin:0">Order Delivered</h1>
            </div>
            <div style="padding:2rem;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px">
                <p><strong>Order:</strong> #${order.id.slice(0, 8).toUpperCase()}</p>
                <p><strong>Buyer:</strong> ${esc(order.customerName)}</p>
                <p style="font-size:1.5rem"><strong>Order value: ₹${Number(order.totalAmount ?? order.vendorPayout).toLocaleString('en-IN')}</strong></p>
                <p style="color:#64748b;font-size:0.85rem">Buyer pays the dealer directly. No platform fee.</p>
            </div>
        </div>`
    });
}

// New-order alert to the DEALER who owns the products in this order.
export async function sendDealerNewOrder(order) {
    if (!process.env.RESEND_API_KEY || !order.dealerEmail) return;
    const ref = order.id.slice(0, 8).toUpperCase();
    const rows = order.items.map(i =>
        `<tr><td style="padding:0.5rem;border-bottom:1px solid #f1f5f9">${esc(i.title)}</td>
             <td style="padding:0.5rem;border-bottom:1px solid #f1f5f9;text-align:center">${i.quantity}</td>
             <td style="padding:0.5rem;border-bottom:1px solid #f1f5f9;text-align:right">₹${Number(i.price * i.quantity).toLocaleString('en-IN')}</td></tr>`
    ).join('');
    try {
        await resend.emails.send({
            from: PLATFORM_EMAIL,
            to: order.dealerEmail,
            subject: `New order #${ref} — ₹${Number(order.totalAmount).toLocaleString('en-IN')}`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
                <div style="background:#0f172a;padding:1.5rem;text-align:center"><h1 style="color:#f97316;margin:0;font-size:1.4rem">New order for your shop</h1></div>
                <div style="padding:1.5rem">
                    <p><strong>Order:</strong> #${ref}</p>
                    <table style="width:100%;border-collapse:collapse;background:#f8fafc">${rows}</table>
                    <p style="font-size:1.2rem"><strong>Total:</strong> ₹${Number(order.totalAmount).toLocaleString('en-IN')}</p>
                    <p><strong>Buyer:</strong> ${esc(order.customerName)}<br/>
                       <strong>Phone:</strong> ${esc(order.buyerPhone || '-')}<br/>
                       <strong>Site address:</strong> ${esc(order.shippingAddress)} ${esc(order.pincode || '')}<br/>
                       <strong>Delivery:</strong> ${order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN') : 'Flexible'} ${esc(order.deliverySlot || '')}<br/>
                       <strong>Payment:</strong> ${esc(order.paymentMethod || 'COD')}</p>
                    <div style="background:#fff7ed;padding:1rem;border-radius:8px;border-left:4px solid #f97316">
                        Call the buyer to confirm, then open <a href="https://www.gobuildbazaar.com/seller">BuildBazaar → Vendor Hub</a> and mark the order <strong>Dispatched</strong> when it leaves your shop. Out of stock? Mark it <strong>Cancelled</strong>.
                    </div>
                </div>
            </div>`,
        });
    } catch (err) {
        console.error('Email Error [Dealer]:', err);
    }
}

// Sent when a buyer deletes their account while an order is still waiting to be sent.
export async function sendDealerOrderCancelled({ id, dealerEmail }) {
    if (!process.env.RESEND_API_KEY || !dealerEmail) return;
    const ref = id.slice(0, 8).toUpperCase();
    try {
        await resend.emails.send({
            from: PLATFORM_EMAIL,
            to: dealerEmail,
            subject: `Order #${ref} cancelled — please do not send it`,
            html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:1.5rem">
                <h2 style="color:#0f172a">Order #${ref} is cancelled</h2>
                <p>The buyer closed their BuildBazaar account, so this order is cancelled. Please do not send the material.</p>
            </div>`,
        });
    } catch (err) {
        console.error('Email Error [Dealer cancel]:', err);
    }
}

// Tells the buyer when the dealer (or admin) cancels their order.
export async function sendOrderCancelled(order) {
    if (!process.env.RESEND_API_KEY || !order.buyerEmail) return;
    const ref = order.id.slice(0, 8).toUpperCase();
    await resend.emails.send({
        from: PLATFORM_EMAIL,
        to: order.buyerEmail,
        subject: `Order #${ref} is cancelled`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:1.5rem">
            <h2 style="color:#0f172a">Order #${ref} is cancelled</h2>
            <p>Hi ${esc(order.customerName)}, the dealer cannot supply this order, so it is cancelled. You do not need to pay anything.</p>
            <p>You can order from <a href="https://www.gobuildbazaar.com/products">another dealer</a>, or WhatsApp us on <a href="https://wa.me/918867855362">+91 88678 55362</a> for help.</p>
        </div>`,
    });
}

// Tells the admin when a buyer taps "Report Issue", so someone really calls them.
export async function sendProblemReported(order) {
    if (!process.env.RESEND_API_KEY || !ADMIN_EMAIL) return;
    const ref = order.id.slice(0, 8).toUpperCase();
    await resend.emails.send({
        from: PLATFORM_EMAIL,
        to: ADMIN_EMAIL,
        subject: `PROBLEM reported - Order #${ref} - call the buyer`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:1.5rem">
            <h2 style="color:#b91c1c">Buyer reported a problem</h2>
            <p><strong>Order:</strong> #${ref}<br/><strong>Buyer:</strong> ${esc(order.customerName)}<br/><strong>Phone:</strong> ${esc(order.buyerPhone || '-')}<br/>
            <strong>Site:</strong> ${esc(order.shippingAddress || '-')}<br/><strong>Value:</strong> ₹${Number(order.totalAmount).toLocaleString('en-IN')}</p>
        </div>`,
    });
}
