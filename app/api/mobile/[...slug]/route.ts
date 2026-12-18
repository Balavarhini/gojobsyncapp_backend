import { NextRequest, NextResponse } from 'next/server';

function jsonNotFound(req: NextRequest) {
  return NextResponse.json(
    { error: 'Mobile API endpoint not found', path: req.nextUrl.pathname },
    { status: 404 }
  );
}

export const GET = jsonNotFound;
export const POST = jsonNotFound;
export const PUT = jsonNotFound;
export const PATCH = jsonNotFound;
export const DELETE = jsonNotFound;

