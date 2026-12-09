import { NextRequest } from 'next/server';
import { createIhsanIconResponse } from '@/lib/pwa-icon-image';

const ALLOWED_SIZES = new Set([180, 192, 512]);

export async function GET(request: NextRequest) {
  const sizeParam = Number(request.nextUrl.searchParams.get('size'));
  const size = ALLOWED_SIZES.has(sizeParam) ? sizeParam : 512;

  return createIhsanIconResponse(size, {
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
