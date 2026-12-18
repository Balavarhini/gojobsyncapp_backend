import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { finalizeVerifiedCandidatePayment } from '@/lib/candidatePaymentProcessor';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    const webhookSecret = (
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      process.env.RAZORPAY_KEY_SECRET ||
      ''
    ).trim();

    if (!webhookSecret || !signature) {
      return NextResponse.json({ error: 'Missing webhook signature or secret' }, { status: 400 });
    }

    const expectedSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    if (expectedSig !== signature) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = String(event?.event || '');
    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;

    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || '';
    const razorpayPaymentId = paymentEntity?.id || '';

    if (!razorpayOrderId) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'No order_id in event' });
    }

    const subscription = await (prisma as any).candidateSubscription.findFirst({
      where: { razorpayOrderId },
    });

    if (!subscription) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'Order not found' });
    }

    if (eventType === 'payment.failed') {
      if (subscription.status === 'pending') {
        await (prisma as any).candidateSubscription.update({
          where: { id: subscription.id },
          data: { status: 'failed' },
        });
      }
      return NextResponse.json({ ok: true, status: 'failed' });
    }

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (!razorpayPaymentId) {
        return NextResponse.json({ error: 'Missing payment id in captured event' }, { status: 400 });
      }
      const res = await finalizeVerifiedCandidatePayment({
        candidateId: subscription.candidateAccountId,
        razorpayOrderId,
        razorpayPaymentId,
      });
      return NextResponse.json({ ok: true, ...res });
    }

    return NextResponse.json({ ok: true, ignored: true, event: eventType });
  } catch (err: any) {
    console.error('[razorpay-webhook] Error:', err?.message || err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

