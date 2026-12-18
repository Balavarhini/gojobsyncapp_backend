export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { rotateMobileRefreshToken } from '@/lib/mobileSession';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const refreshToken = typeof body?.refreshToken === 'string' ? body.refreshToken.trim() : '';
    if (!refreshToken) {
      return NextResponse.json({ error: 'Refresh token is required.' }, { status: 400 });
    }

    const rotated = await rotateMobileRefreshToken(refreshToken);
    if (!rotated) {
      return NextResponse.json({ error: 'Session expired. Please sign in again.' }, { status: 401 });
    }

    return NextResponse.json({
      token: rotated.accessToken,
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
      expiresIn: rotated.expiresIn,
    });
  } catch (err) {
    console.error('Mobile refresh token error:', err);
    return NextResponse.json({ error: 'Could not refresh session.' }, { status: 500 });
  }
}

