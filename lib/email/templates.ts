import { escapeHtml } from './escape'

type InvoiceEmailData = {
  invoiceNumber: string
  clientName:    string
  senderName:    string
  total:         string
  currency:      string
  dueDate:       string
  invoiceUrl:    string
  notes?:        string | null
}

function base(content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Georgia', serif;
      background: #FAFAF9;
      color: #1C1917;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      max-width: 520px;
      margin: 40px auto;
      background: #fff;
      border: 1px solid #E7E5E4;
      border-radius: 12px;
      overflow: hidden;
    }
    .header {
      background: #1C1917;
      padding: 28px 36px;
    }
    .logo {
      font-size: 20px;
      font-weight: 700;
      color: #FAFAF9;
      letter-spacing: -0.5px;
    }
    .body { padding: 32px 36px; }
    .label {
      font-size: 10px;
      font-family: 'Helvetica Neue', sans-serif;
      letter-spacing: 1.4px;
      text-transform: uppercase;
      color: #A8A29E;
      margin-bottom: 4px;
    }
    .value {
      font-size: 14px;
      color: #1C1917;
      font-family: 'Helvetica Neue', sans-serif;
    }
    .divider {
      height: 1px;
      background: #F5F5F4;
      margin: 20px 0;
    }
    .total-box {
      background: #F5F5F4;
      border-radius: 8px;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 20px 0;
    }
    .total-label {
      font-size: 12px;
      font-family: 'Helvetica Neue', sans-serif;
      color: #78716C;
    }
    .total-amount {
      font-size: 22px;
      font-weight: 700;
      color: #1C1917;
      font-family: 'Georgia', serif;
    }
    .cta {
      display: block;
      background: #1C1917;
      color: #FAFAF9 !important;
      text-decoration: none;
      text-align: center;
      padding: 14px 24px;
      border-radius: 8px;
      font-size: 14px;
      font-family: 'Helvetica Neue', sans-serif;
      font-weight: 600;
      margin: 24px 0 0;
      letter-spacing: 0.3px;
    }
    .note {
      font-size: 13px;
      font-family: 'Helvetica Neue', sans-serif;
      color: #78716C;
      line-height: 1.6;
      font-style: italic;
      background: #FAFAF9;
      border-left: 3px solid #E7E5E4;
      padding: 10px 14px;
      border-radius: 0 6px 6px 0;
      margin-top: 20px;
    }
    .footer {
      padding: 16px 36px;
      border-top: 1px solid #F5F5F4;
      text-align: center;
    }
    .footer p {
      font-size: 11px;
      font-family: 'Helvetica Neue', sans-serif;
      color: #D6D3D1;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <span class="logo">Billr</span>
    </div>
    ${content}
    <div class="footer">
      <p>Sent via Billr · Invoice tool for freelancers</p>
    </div>
  </div>
</body>
</html>`
}

const SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', BDT: '৳',
}

function safeFields(d: InvoiceEmailData) {
  return {
    invoiceNumber: escapeHtml(d.invoiceNumber),
    clientName:    escapeHtml(d.clientName),
    senderName:    escapeHtml(d.senderName),
    dueDate:       escapeHtml(d.dueDate),
    invoiceUrl:    escapeHtml(d.invoiceUrl),
    notes:         d.notes ? escapeHtml(d.notes) : null,
    totalDisplay:  escapeHtml(parseFloat(d.total).toFixed(2)),
  }
}

export function invoiceSentTemplate(d: InvoiceEmailData): string {
  const sym = SYMBOLS[d.currency] ?? '$'
  const s = safeFields(d)
  return base(`
    <div class="body">
      <p class="label">Invoice from</p>
      <p class="value" style="font-size:16px;font-weight:700;
         margin-bottom:20px;">${s.senderName}</p>

      <div class="divider"></div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;
                  margin-bottom:4px;">
        <div>
          <p class="label">Invoice</p>
          <p class="value" style="font-family:monospace;font-weight:600;">
            ${s.invoiceNumber}
          </p>
        </div>
        <div>
          <p class="label">Due date</p>
          <p class="value">${s.dueDate}</p>
        </div>
      </div>

      <div class="total-box">
        <span class="total-label">Amount due</span>
        <span class="total-amount">${sym}${s.totalDisplay}</span>
      </div>

      ${s.notes
        ? `<div class="note">${s.notes}</div>`
        : ''
      }

      <a href="${s.invoiceUrl}" class="cta">
        View Invoice &amp; Pay →
      </a>

      <p style="font-size:12px;font-family:'Helvetica Neue',sans-serif;
                color:#A8A29E;text-align:center;margin-top:16px;">
        Having trouble with the button?
        <a href="${s.invoiceUrl}"
           style="color:#78716C;">${s.invoiceUrl}</a>
      </p>
    </div>
  `)
}

export function paymentConfirmationTemplate(d: InvoiceEmailData): string {
  const sym = SYMBOLS[d.currency] ?? '$'
  const s = safeFields(d)
  return base(`
    <div class="body">
      <p style="font-size:28px;text-align:center;margin-bottom:8px;">✓</p>
      <h2 style="font-size:22px;text-align:center;margin-bottom:4px;
                 color:#1C1917;">Payment confirmed</h2>
      <p style="font-size:14px;text-align:center;color:#78716C;
                font-family:'Helvetica Neue',sans-serif;margin-bottom:24px;">
        ${s.senderName} has marked this invoice as paid.
      </p>

      <div class="divider"></div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
        <div>
          <p class="label">Invoice</p>
          <p class="value" style="font-family:monospace;font-weight:600;">
            ${s.invoiceNumber}
          </p>
        </div>
        <div>
          <p class="label">Amount</p>
          <p class="value" style="font-weight:700;">
            ${sym}${s.totalDisplay}
          </p>
        </div>
      </div>

      <div class="divider"></div>

      <p style="font-size:13px;font-family:'Helvetica Neue',sans-serif;
                color:#78716C;text-align:center;line-height:1.6;">
        Thank you for your payment. Please keep this email
        for your records.
      </p>

      <a href="${s.invoiceUrl}" class="cta">
        View Invoice
      </a>
    </div>
  `)
}
