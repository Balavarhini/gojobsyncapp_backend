import { NextRequest, NextResponse } from 'next/server';
import { GET as getMe, PUT as putMe } from '../me/route';

export async function GET(req: NextRequest) {
  return getMe(req);
}

export async function PUT(req: NextRequest) {
  return putMe(req);
}

export async function POST(req: NextRequest) {
  return putMe(req);
}
