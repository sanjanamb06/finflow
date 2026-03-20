// ── Shared helpers ────────────────────────────────────────────
const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);

const baseStyle = `
  font-family: 'Segoe UI', Arial, sans-serif;
  max-width: 560px;
  margin: 0 auto;
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
`;
const headerStyle = (color = '#3b82f6') => `
  background: ${color};
  padding: 28px 32px;
  text-align: center;
`;
const bodyStyle = `padding: 32px;`;
const footerStyle = `
  background: #f8fafc;
  padding: 20px 32px;
  text-align: center;
  font-size: 12px;
  color: #94a3b8;
  border-top: 1px solid #e2e8f0;
`;
const badge = (amount, color = '#3b82f6') => `
  <div style="text-align:center; margin: 24px 0;">
    <span style="
      display:inline-block;
      background:${color}15;
      border:2px solid ${color};
      border-radius:50px;
      padding: 12px 32px;
      font-size:28px;
      font-weight:700;
      color:${color};
    ">${inr(amount)}</span>
  </div>`;
const btnLink = (href, label, color = '#3b82f6') => `
  <div style="text-align:center; margin-top:28px;">
    <a href="${href}" style="
      display:inline-block;
      background:${color};
      color:#fff;
      padding:14px 36px;
      border-radius:8px;
      font-weight:600;
      font-size:15px;
      text-decoration:none;
    ">${label}</a>
  </div>`;

// ── Templates ─────────────────────────────────────────────────

/**
 * Welcome email on registration
 */
const welcomeEmail = ({ full_name, account_type }) => ({
  subject: '🎉 Welcome to FinFlow!',
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle()}">
      <h1 style="color:#fff;margin:0;font-size:26px;">Welcome to FinFlow ₹</h1>
      <p style="color:#bfdbfe;margin:8px 0 0;">Your ${account_type === 'BUSINESS' ? 'Business' : 'Personal'} digital wallet is ready</p>
    </div>
    <div style="${bodyStyle}">
      <h2 style="color:#1e293b;margin-top:0;">Hi ${full_name} 👋</h2>
      <p style="color:#475569;line-height:1.7;">
        Your FinFlow account has been created successfully. You can now:
      </p>
      <ul style="color:#475569;line-height:2;">
        <li>💳 Add funds to your wallet</li>
        <li>💸 Send money instantly to any FinFlow user</li>
        <li>📋 Track all your transactions in real-time</li>
        ${account_type === 'BUSINESS' ? '<li>🧾 Create & send professional invoices</li><li>📊 View business analytics</li>' : ''}
      </ul>
      <p style="color:#475569;">Your starting balance is <strong>₹0.00</strong>. Add funds to get started.</p>
    </div>
    <div style="${footerStyle}">
      © ${new Date().getFullYear()} FinFlow · Secure Digital Payments · You're receiving this because you registered.
    </div>
  </div>`,
});

/**
 * Deposit confirmation
 */
const depositEmail = ({ full_name, amount, new_balance }) => ({
  subject: `✅ ₹${parseFloat(amount).toFixed(2)} Added to Your FinFlow Wallet`,
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle('#22c55e')}">
      <h1 style="color:#fff;margin:0;font-size:22px;">Deposit Successful</h1>
    </div>
    <div style="${bodyStyle}">
      <p style="color:#475569;">Hi <strong>${full_name}</strong>,</p>
      <p style="color:#475569;">Your wallet has been topped up.</p>
      ${badge(amount, '#22c55e')}
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Transaction Type</td>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;font-weight:600;text-align:right;">Wallet Deposit</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;">New Balance</td>
          <td style="padding:10px 0;color:#22c55e;font-weight:700;text-align:right;">${inr(new_balance)}</td>
        </tr>
      </table>
    </div>
    <div style="${footerStyle}">© ${new Date().getFullYear()} FinFlow · Secure Digital Payments</div>
  </div>`,
});

/**
 * Debit notification (sender)
 */
const debitEmail = ({ full_name, amount, receiver_name, receiver_email, description, new_balance }) => ({
  subject: `💸 You Sent ${inr(amount)} via FinFlow`,
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle('#3b82f6')}">
      <h1 style="color:#fff;margin:0;font-size:22px;">Money Sent</h1>
    </div>
    <div style="${bodyStyle}">
      <p style="color:#475569;">Hi <strong>${full_name}</strong>,</p>
      <p style="color:#475569;">Your transfer was successful.</p>
      ${badge(amount, '#3b82f6')}
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Sent To</td>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;font-weight:600;text-align:right;">${receiver_name}<br><span style="font-weight:400;font-size:13px;color:#94a3b8;">${receiver_email}</span></td>
        </tr>
        ${description ? `<tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Note</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;text-align:right;">${description}</td></tr>` : ''}
        <tr>
          <td style="padding:10px 0;color:#64748b;">Remaining Balance</td>
          <td style="padding:10px 0;color:#ef4444;font-weight:700;text-align:right;">${inr(new_balance)}</td>
        </tr>
      </table>
    </div>
    <div style="${footerStyle}">© ${new Date().getFullYear()} FinFlow · If you did not initiate this, contact support immediately.</div>
  </div>`,
});

/**
 * Credit notification (receiver)
 */
const creditEmail = ({ full_name, amount, sender_name, sender_email, description, new_balance }) => ({
  subject: `🎉 You Received ${inr(amount)} on FinFlow`,
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle('#22c55e')}">
      <h1 style="color:#fff;margin:0;font-size:22px;">Money Received</h1>
    </div>
    <div style="${bodyStyle}">
      <p style="color:#475569;">Hi <strong>${full_name}</strong>,</p>
      <p style="color:#475569;">Someone sent you money! 🎊</p>
      ${badge(amount, '#22c55e')}
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">From</td>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;font-weight:600;text-align:right;">${sender_name}<br><span style="font-weight:400;font-size:13px;color:#94a3b8;">${sender_email}</span></td>
        </tr>
        ${description ? `<tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Note</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;text-align:right;">${description}</td></tr>` : ''}
        <tr>
          <td style="padding:10px 0;color:#64748b;">New Balance</td>
          <td style="padding:10px 0;color:#22c55e;font-weight:700;text-align:right;">${inr(new_balance)}</td>
        </tr>
      </table>
    </div>
    <div style="${footerStyle}">© ${new Date().getFullYear()} FinFlow · Secure Digital Payments</div>
  </div>`,
});

/**
 * Payment request email (sent to the payer)
 */
const paymentRequestEmail = ({ requester_name, payer_email, amount, description, pay_link, expires_at }) => ({
  subject: `💰 ${requester_name} is requesting ${inr(amount)} from you`,
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle('#f59e0b')}">
      <h1 style="color:#fff;margin:0;font-size:22px;">Payment Request</h1>
    </div>
    <div style="${bodyStyle}">
      <p style="color:#475569;">Hi,</p>
      <p style="color:#1e293b;font-size:16px;"><strong>${requester_name}</strong> has sent you a payment request on FinFlow.</p>
      ${badge(amount, '#f59e0b')}
      ${description ? `<p style="text-align:center;color:#64748b;font-style:italic;">"${description}"</p>` : ''}
      <p style="text-align:center;color:#94a3b8;font-size:13px;">This request expires on ${new Date(expires_at).toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })}</p>
      ${btnLink(pay_link, 'Pay Now →', '#f59e0b')}
      <p style="color:#94a3b8;font-size:12px;margin-top:24px;text-align:center;">
        Don't have a FinFlow account? <a href="${process.env.FRONTEND_URL}/register">Create one free</a> to pay instantly.
      </p>
    </div>
    <div style="${footerStyle}">© ${new Date().getFullYear()} FinFlow · Secure Digital Payments</div>
  </div>`,
});

/**
 * Payment request fulfilled — notify requester
 */
const paymentRequestPaidEmail = ({ requester_name, payer_email, amount }) => ({
  subject: `✅ Your payment request of ${inr(amount)} has been paid!`,
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle('#22c55e')}">
      <h1 style="color:#fff;margin:0;font-size:22px;">Request Paid!</h1>
    </div>
    <div style="${bodyStyle}">
      <p style="color:#475569;">Hi <strong>${requester_name}</strong>,</p>
      <p style="color:#475569;">Great news — your payment request has been fulfilled.</p>
      ${badge(amount, '#22c55e')}
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <tr>
          <td style="padding:10px 0;color:#64748b;">Paid By</td>
          <td style="padding:10px 0;color:#1e293b;font-weight:600;text-align:right;">${payer_email}</td>
        </tr>
      </table>
      <p style="color:#475569;margin-top:16px;">The funds have been added to your FinFlow wallet.</p>
    </div>
    <div style="${footerStyle}">© ${new Date().getFullYear()} FinFlow</div>
  </div>`,
});

/**
 * Invoice sent to client
 */
const invoiceSentEmail = ({ client_name, business_name, invoice_id, total_amount, due_date, items, pay_link }) => ({
  subject: `🧾 Invoice #${invoice_id} from ${business_name} — ${inr(total_amount)}`,
  html: `
  <div style="${baseStyle}">
    <div style="${headerStyle('#3b82f6')}">
      <h1 style="color:#fff;margin:0;font-size:22px;">Invoice from ${business_name}</h1>
      <p style="color:#bfdbfe;margin:6px 0 0;">Invoice #${invoice_id}</p>
    </div>
    <div style="${bodyStyle}">
      <p style="color:#475569;">Hi <strong>${client_name}</strong>,</p>
      <p style="color:#475569;">Please find your invoice details below. Payment is due by <strong>${new Date(due_date).toLocaleDateString('en-IN', {day:'2-digit',month:'long',year:'numeric'})}</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:24px 0;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:10px;text-align:left;color:#475569;font-size:13px;">Description</th>
            <th style="padding:10px;text-align:right;color:#475569;font-size:13px;">Qty</th>
            <th style="padding:10px;text-align:right;color:#475569;font-size:13px;">Unit Price</th>
            <th style="padding:10px;text-align:right;color:#475569;font-size:13px;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#1e293b;">${item.description}</td>
              <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#1e293b;text-align:right;">${item.quantity}</td>
              <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#1e293b;text-align:right;">${inr(item.unit_price)}</td>
              <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#1e293b;text-align:right;">${inr(item.quantity * item.unit_price)}</td>
            </tr>`).join('')}
          <tr style="background:#f8fafc;">
            <td colspan="3" style="padding:12px;font-weight:700;color:#1e293b;text-align:right;">Total Due</td>
            <td style="padding:12px;font-weight:700;color:#3b82f6;font-size:18px;text-align:right;">${inr(total_amount)}</td>
          </tr>
        </tbody>
      </table>
      ${pay_link ? btnLink(pay_link, 'Pay Invoice →', '#3b82f6') : ''}
    </div>
    <div style="${footerStyle}">© ${new Date().getFullYear()} FinFlow · Powered by ${business_name}</div>
  </div>`,
});

module.exports = {
  welcomeEmail,
  depositEmail,
  debitEmail,
  creditEmail,
  paymentRequestEmail,
  paymentRequestPaidEmail,
  invoiceSentEmail,
};
