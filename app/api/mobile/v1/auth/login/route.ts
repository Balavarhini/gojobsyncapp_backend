import { NextRequest } from 'next/server';
import { POST as mobileLogin } from '@/app/api/mobile/auth/login/route';

// POST /api/mobile/v1/auth/login  { email, password } -> { token, accessToken, refreshToken, candidate }
export async function POST(req: NextRequest) {
  return mobileLogin(req);
}
