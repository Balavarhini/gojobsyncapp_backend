import { NextRequest, NextResponse } from 'next/server';
import { sendWhatsApp } from '@/lib/whatsapp';
import { verifyUserAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    // Only authenticated CRM users can send manual WhatsApp messages
    const auth = await verifyUserAuth(req);
    if (!auth.success) return auth.response!;

    const { phone, message } = await req.json();
    if (!phone || !message) {
      return NextResponse.json({ error: 'phone and message are required' }, { status: 400 });
    }

    const result = await sendWhatsApp(phone, message);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
