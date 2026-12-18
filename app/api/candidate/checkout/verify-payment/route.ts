import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/db';
import { verifyCandidateAuth } from '@/lib/auth';
import { finalizeVerifiedCandidatePayment } from '@/lib/candidatePaymentProcessor';

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyCandidateAuth(req);
    if (!auth.success) {
      return auth.response!;
    }
    const candidateId = auth.data!.candidateId;

    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      candidateId: bodyCandidateId,
    } = await req.json();

    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return NextResponse.json(
        { error: 'Missing Razorpay payment verification fields.' },
        { status: 400 }
      );
    }

    if (bodyCandidateId && bodyCandidateId !== candidateId) {
      return NextResponse.json(
        { error: 'Forbidden: Candidate session mismatch' },
        { status: 403 }
      );
    }

    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keySecret) {
      console.error('RAZORPAY_KEY_SECRET missing in environment');
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    // 1. Verify HMAC-SHA256 Razorpay signature
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(text)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    const subscription = await (prisma as any).candidateSubscription.findFirst({
      where: {
        razorpayOrderId: razorpay_order_id,
        candidateAccountId: candidateId,
      },
    });
    if (!subscription) {
      return NextResponse.json({ error: 'Subscription order not found' }, { status: 404 });
    }

    // 2. Verify order amount & currency with Razorpay API when live order
    if (keyId && keySecret && !String(razorpay_order_id).startsWith('order_test_local_')) {
      try {
        const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const rzpOrder: any = await razorpay.orders.fetch(razorpay_order_id);
        const expectedPaise = Math.round(Number(subscription.totalAmount) * 100);
        if (
          rzpOrder &&
          (rzpOrder.currency !== (subscription.currency || 'INR') ||
            Number(rzpOrder.amount) !== expectedPaise)
        ) {
          return NextResponse.json(
            { error: 'Payment amount or currency mismatch' },
            { status: 400 }
          );
        }
      } catch (rzpErr) {
        console.warn('Razorpay order fetch warning:', (rzpErr as any)?.message || rzpErr);
      }
    }

    console.info(
      `[checkout/verify-payment] candidate=${candidateId} orderId=${razorpay_order_id} paymentId=${razorpay_payment_id} expectedTotal=₹${subscription.totalAmount} currency=${subscription.currency || 'INR'}`
    );

    const result = await finalizeVerifiedCandidatePayment({
      candidateId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if ('notFound' in result) {
      return NextResponse.json({ error: 'Subscription order not found' }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error verifying payment:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment: ' + error.message },
      { status: 500 }
    );
  }
}
