import { prisma } from '@/lib/db';
import { generateCandidateInvoicePdfBuffer } from '@/lib/candidateInvoicePdf';
import { escapeEmailHtml, GOJOBSYNC_LOGO_CID } from '@/lib/emailTemplate';
import { isDeliverableEmail, sendEmailWithSesFallback } from '@/lib/mail';

export interface PurchaseEmailTemplateParams {
  customerName: string;
  customerEmail: string;
  packageName: string;
  transactionId: string;
  orderId: string;
  invoiceNumber: string;
  purchaseDate: string;
  amountPaid: string;
  paymentStatus?: string;
}

export function buildPurchaseConfirmationEmailHtml(p: PurchaseEmailTemplateParams): string {
  const logoSrc = `cid:${GOJOBSYNC_LOGO_CID}`;
  const status = p.paymentStatus || 'Successful';

  const summaryRows: Array<[string, string]> = [
    ['Customer Name', p.customerName],
    ['Registered Email', p.customerEmail],
    ['Package', p.packageName],
    ['Transaction ID', p.transactionId],
    ['Order ID', p.orderId],
    ['Invoice Number', p.invoiceNumber],
    ['Purchase Date', p.purchaseDate],
    ['Amount Paid', `₹${p.amountPaid}`],
    ['Payment Status', status],
  ];

  const rowsHtml = summaryRows
    .map(
      ([label, val], idx) => `
      <tr>
        <td style="padding:10px 14px;font-size:13px;color:#475569;font-weight:600;border-bottom:${
          idx < summaryRows.length - 1 ? '1px solid #E2E8F0' : 'none'
        };width:42%;">${escapeEmailHtml(label)}</td>
        <td style="padding:10px 14px;font-size:13px;color:${
          label === 'Payment Status' ? '#006D7D' : '#071F45'
        };font-weight:700;border-bottom:${
          idx < summaryRows.length - 1 ? '1px solid #E2E8F0' : 'none'
        };text-align:right;word-break:break-word;">${escapeEmailHtml(val)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Successful – Your GoJobSync Purchase Invoice</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#071F45;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F7FB;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 4px 16px rgba(7,31,69,0.06);">
          <!-- Header with GoJobSync Logo -->
          <tr>
            <td align="center" style="background-color:#071F45;padding:26px 24px;border-bottom:4px solid #057B95;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="background-color:#FFFFFF;border-radius:12px;padding:8px 12px;">
                    <img src="${logoSrc}" alt="GoJobSync" width="44" height="44" style="display:block;width:44px;height:44px;object-fit:contain;border:0;" />
                  </td>
                </tr>
              </table>
              <div style="margin-top:12px;font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">
                GoJob<span style="color:#E0F4F8;">Sync</span>
              </div>
              <div style="margin-top:4px;font-size:12px;font-weight:600;color:#E0F4F8;letter-spacing:0.6px;text-transform:uppercase;">
                Payment Confirmation &amp; Invoice
              </div>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 26px 22px 26px;">
              <p style="margin:0 0 14px 0;font-size:16px;font-weight:700;color:#071F45;">
                Dear ${escapeEmailHtml(p.customerName)},
              </p>
              <p style="margin:0 0 12px 0;font-size:14.5px;line-height:1.6;color:#475569;">
                Thank you for choosing GoJobSync!
              </p>
              <p style="margin:0 0 12px 0;font-size:14.5px;line-height:1.6;color:#475569;">
                We are happy to confirm that your payment has been successfully completed. Your purchased package is now available in your GoJobSync account.
              </p>

              <!-- Purchase Summary -->
              <div style="margin:22px 0 10px 0;font-size:14px;font-weight:800;color:#071F45;text-transform:uppercase;letter-spacing:0.5px;">
                Purchase Summary
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
                ${rowsHtml}
              </table>

              <p style="margin:20px 0 12px 0;font-size:14.5px;line-height:1.6;color:#475569;">
                Please find your invoice attached to this email for your reference.
              </p>
              <p style="margin:0 0 18px 0;font-size:14.5px;line-height:1.6;color:#475569;">
                Thank you for choosing GoJobSync. We wish you success in your career journey!
              </p>

              <p style="margin:0;font-size:14px;line-height:1.6;color:#071F45;font-weight:700;">
                Best Regards,<br />
                GoJobSync Team<br />
                <a href="https://www.gojobsync.com" style="color:#057B95;text-decoration:none;font-weight:600;">www.gojobsync.com</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color:#F1F5F9;padding:14px 20px;border-top:1px solid #E2E8F0;">
              <p style="margin:0;font-size:12px;color:#64748B;">
                Need help? Contact <a href="mailto:hr@gojobsync.com" style="color:#057B95;text-decoration:none;">hr@gojobsync.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function generateSequentialInvoiceNumber(): Promise<string> {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `GJS-${ym}-`;
  const count = await (prisma as any).candidateInvoice.count({
    where: { invoiceNumber: { startsWith: prefix } },
  });
  const seq = String(count + 1).padStart(4, '0');
  const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${prefix}${seq}-${suffix}`;
}

export async function sendPurchaseConfirmationEmail(invoiceId: string): Promise<{
  sent: boolean;
  alreadySent?: boolean;
  error?: string;
}> {
  try {
    const invoice = await (prisma as any).candidateInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        candidateAccount: {
          select: { name: true, email: true, phone: true, location: true, city: true, state: true },
        },
      },
    });
    if (!invoice) {
      return { sent: false, error: 'Invoice not found' };
    }

    // Ensure email is sent only once per successful transaction
    if (invoice.emailStatus === 'sent') {
      return { sent: true, alreadySent: true };
    }

    const toEmail = (invoice.email || invoice.candidateAccount?.email || '').trim();
    if (!isDeliverableEmail(toEmail)) {
      await (prisma as any).candidateInvoice.update({
        where: { id: invoice.id },
        data: { emailStatus: 'failed', emailError: 'Invalid or undeliverable candidate email' },
      });
      return { sent: false, error: 'Invalid candidate email' };
    }

    const customerName = invoice.candidateName || invoice.candidateAccount?.name || 'Candidate';
    const purchaseDate = new Date(invoice.paidAt || invoice.createdAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const pdfBuffer = generateCandidateInvoicePdfBuffer({
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.paidAt || invoice.createdAt,
      candidateName: customerName,
      candidateEmail: toEmail,
      candidatePhone: invoice.candidateAccount?.phone,
      candidateLocation:
        invoice.candidateAccount?.location ||
        [invoice.candidateAccount?.city, invoice.candidateAccount?.state].filter(Boolean).join(', '),
      packageName: invoice.planName,
      razorpayOrderId: invoice.razorpayOrderId,
      razorpayPaymentId: invoice.razorpayPaymentId,
      amount: invoice.amount,
      gstRate: invoice.gstRate ?? 18,
      gstAmount: invoice.gstAmount,
      totalAmount: invoice.totalAmount,
      status: 'PAID',
    });

    const subject = 'Payment Successful – Your GoJobSync Purchase Invoice';
    const html = buildPurchaseConfirmationEmailHtml({
      customerName,
      customerEmail: toEmail,
      packageName: invoice.planName,
      transactionId: invoice.razorpayPaymentId || invoice.invoiceNumber,
      orderId: invoice.razorpayOrderId || '—',
      invoiceNumber: invoice.invoiceNumber,
      purchaseDate,
      amountPaid: Number(invoice.totalAmount).toFixed(2),
      paymentStatus: 'Successful',
    });

    const sendRes = await sendEmailWithSesFallback({
      to: toEmail,
      subject,
      html,
      attachments: [
        {
          filename: `${invoice.invoiceNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    if (sendRes.success) {
      await (prisma as any).candidateInvoice.update({
        where: { id: invoice.id },
        data: {
          emailStatus: 'sent',
          emailSentAt: new Date(),
          emailError: null,
        },
      });
      return { sent: true };
    }

    await (prisma as any).candidateInvoice.update({
      where: { id: invoice.id },
      data: {
        emailStatus: 'failed',
        emailError: sendRes.error || 'Email delivery failed',
      },
    });
    return { sent: false, error: sendRes.error };
  } catch (err: any) {
    console.error('[purchase-email] Non-fatal error:', err?.message || err);
    try {
      await (prisma as any).candidateInvoice.update({
        where: { id: invoiceId },
        data: {
          emailStatus: 'failed',
          emailError: String(err?.message || 'Unexpected email error').slice(0, 250),
        },
      });
    } catch {
      /* ignore */
    }
    return { sent: false, error: err?.message || 'Email error' };
  }
}

