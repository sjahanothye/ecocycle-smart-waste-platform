import type { CollectionRequest, PaymentRecord } from './types';
import { formatCurrency, formatDate, formatDateTime } from './utils';

function escapeHtml(str: string | undefined | null): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printCollectionInvoice(
  request: CollectionRequest,
  payment?: PaymentRecord | null
) {
  const win = window.open('', '_blank', 'width=850,height=950');
  if (!win) {
    window.print();
    return;
  }

  const totalAmount =
    payment?.amount ?? request.finalTotalFee ?? request.estimatedTotalFee;

  const rowsHtml = request.items
    .map((item) => {
      const weight =
        item.actualWeightKg > 0 ? item.actualWeightKg : item.estimatedWeightKg;
      const lineTotal = weight * item.unitPricePerKg;
      return `
        <tr>
          <td>${escapeHtml(item.categoryName)}</td>
          <td>${weight.toFixed(2)} kg</td>
          <td>${escapeHtml(formatCurrency(item.unitPricePerKg))}/kg</td>
          <td style="text-align:right;font-weight:600;">${escapeHtml(
            formatCurrency(lineTotal)
          )}</td>
        </tr>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>EcoCycle Invoice - ${escapeHtml(request.requestNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
    .card { max-width: 720px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #eef2ff; padding-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 800; color: #312e81; }
    .brand span { color: #0891b2; }
    .badge { display: inline-block; padding: 6px 12px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 24px 0; font-size: 13px; }
    .label { color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    th { text-align: left; background: #f8fafc; color: #475569; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 11px; text-transform: uppercase; }
    td { padding: 12px; border-bottom: 1px solid #f1f5f9; }
    .total-box { margin-top: 20px; display: flex; justify-content: flex-end; }
    .total-inner { background: #eef2ff; border-radius: 12px; padding: 14px 20px; text-align: right; }
    .total-amount { font-size: 22px; font-weight: 800; color: #312e81; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px dashed #cbd5e1; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div class="brand">Eco<span>Cycle</span></div>
        <div style="font-size:12px;color:#64748b;margin-top:4px;">Smart Waste Collection & Recycling Platform</div>
      </div>
      <div style="text-align:right;">
        <div class="badge">${escapeHtml(request.paymentStatus)}</div>
        <div style="font-size:13px;font-weight:700;margin-top:8px;">${escapeHtml(request.requestNumber)}</div>
        <div style="font-size:11px;color:#64748b;">Issued: ${escapeHtml(formatDateTime(payment?.paidAt || request.updatedAt))}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="label">Billed To</div>
        <div style="font-weight:700;">${escapeHtml(request.customerInfo.name)}</div>
        <div>${escapeHtml(request.customerInfo.email)}</div>
        <div>${escapeHtml(request.customerInfo.phone || '')}</div>
        <div style="margin-top:4px;color:#475569;">${escapeHtml(request.pickupAddress)} (${escapeHtml(request.cityOrArea)})</div>
      </div>
      <div>
        <div class="label">Payment & Service Details</div>
        <div><strong>Request Status:</strong> ${escapeHtml(request.status.replace(/_/g, ' '))}</div>
        <div><strong>Pickup Date:</strong> ${escapeHtml(formatDate(request.scheduledPickupDate || request.preferredPickupDate))}</div>
        <div><strong>Operator:</strong> ${escapeHtml(request.assignedOperatorInfo?.name || 'Assigned Team')}</div>
        ${
          payment?.transactionId
            ? `<div><strong>Transaction ID:</strong> <span style="font-family:monospace;font-size:11px;">${escapeHtml(payment.transactionId)}</span></div>`
            : ''
        }
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Waste Category</th>
          <th>Collected Weight</th>
          <th>Unit Rate</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="total-box">
      <div class="total-inner">
        <div style="font-size:12px;color:#4338ca;font-weight:600;">Total Paid Amount</div>
        <div class="total-amount">${escapeHtml(formatCurrency(totalAmount))}</div>
      </div>
    </div>

    <div class="footer">
      <span>Thank you for choosing EcoCycle for responsible recycling.</span>
      <span>support@ecocycle.com</span>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function printPaymentTransactionReceipt(payment: PaymentRecord) {
  const win = window.open('', '_blank', 'width=720,height=780');
  if (!win) {
    window.print();
    return;
  }

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>EcoCycle Payment Receipt - ${escapeHtml(payment.requestNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 32px; }
    .card { max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; }
    .brand { font-size: 22px; font-weight: 800; color: #312e81; }
    .brand span { color: #0891b2; }
    .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
    .total { margin-top: 18px; background: #eef2ff; padding: 14px 18px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; }
    @media print { body { padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #eef2ff;padding-bottom:16px;margin-bottom:16px;">
      <div>
        <div class="brand">Eco<span>Cycle</span></div>
        <div style="font-size:12px;color:#64748b;">Official Payment Receipt</div>
      </div>
      <span style="padding:5px 12px;border-radius:999px;background:#dcfce7;color:#166534;font-size:12px;font-weight:700;">${escapeHtml(payment.status)}</span>
    </div>
    <div class="row"><span style="color:#64748b;">Request Number</span><strong>${escapeHtml(payment.requestNumber)}</strong></div>
    <div class="row"><span style="color:#64748b;">Transaction ID</span><span style="font-family:monospace;font-size:12px;">${escapeHtml(payment.transactionId || payment.stripeSessionId || '—')}</span></div>
    <div class="row"><span style="color:#64748b;">Payment Method</span><span style="text-transform:uppercase;">${escapeHtml(payment.paymentMethod)}</span></div>
    <div class="row"><span style="color:#64748b;">Payment Date</span><span>${escapeHtml(formatDateTime(payment.paidAt || payment.createdAt))}</span></div>
    <div class="total">
      <span style="font-weight:600;color:#312e81;">Amount Paid</span>
      <strong style="font-size:20px;color:#312e81;">${escapeHtml(formatCurrency(payment.amount))}</strong>
    </div>
    <p style="margin-top:24px;font-size:11px;color:#64748b;text-align:center;">EcoCycle Smart Waste Collection & Recycling Platform • Verified Online Receipt</p>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
