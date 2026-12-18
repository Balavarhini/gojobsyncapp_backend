export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { resolveMobilePlanById } from '@/lib/candidatePackages';
import {
  grantOrExtendEntitlement,
  revokeEntitlementByTransaction,
} from '@/lib/userEntitlements';

export async function POST(req: NextRequest) {
  const secret = process.env.REVENUECAT_WEBHOOK_SECRET || '';
  if (!secret) {
    console.error('REVENUECAT_WEBHOOK_SECRET is not set.');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
  }

  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
  if (bearer !== secret) {
    return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
  }

  const payload = await req.json().catch(() => null);
  const event = payload?.event;
  if (!event || !event.type) {
    return NextResponse.json({ error: 'Invalid RevenueCat payload' }, { status: 400 });
  }

  const type = String(event.type).toUpperCase();
  const userId = String(event.app_user_id || '').trim();
  const productId = String(event.product_id || '').trim();
  const transactionId = String(event.transaction_id || event.original_transaction_id || event.id || '').trim();
  const store = String(event.store || '').toUpperCase();
  const source = store === 'APP_STORE' || store === 'MAC_APP_STORE' ? 'app_store' : 'google_play';

  if (!userId) {
    return NextResponse.json({ ok: true, ignored: 'missing app_user_id' });
  }

  if (type === 'INITIAL_PURCHASE' || type === 'NON_RENEWING_PURCHASE' || type === 'RENEWAL' || type === 'PRODUCT_CHANGE') {
    const plan = resolveMobilePlanById(productId);
    if (!plan) {
      return NextResponse.json({ error: `Unknown product_id: ${productId}` }, { status: 400 });
    }
    await grantOrExtendEntitlement({
      userId,
      planId: plan.planId,
      source,
      transactionId: transactionId || undefined,
      durationDays: plan.durationDays,
    });
    return NextResponse.json({ ok: true, granted: plan.planId });
  }

  if (type === 'CANCELLATION' || type === 'EXPIRATION' || type === 'BILLING_ISSUE') {
    if (event.cancel_reason === 'CUSTOMER_SUPPORT' || type === 'EXPIRATION') {
      await revokeEntitlementByTransaction(transactionId, type === 'EXPIRATION' ? 'expired' : 'refunded');
    }
    return NextResponse.json({ ok: true, handled: type });
  }

  return NextResponse.json({ ok: true, ignored: type });
}

