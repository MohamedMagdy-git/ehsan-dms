import { NextRequest } from 'next/server';
import { createIhsanIconResponse, type PwaIconPurpose } from '@/lib/pwa-icon-image';

const ALLOWED_SIZES = new Set([180, 192, 512]);

export async function GET(request: NextRequest) {
  const sizeParam = Number(request.nextUrl.searchParams.get('size'));
  const purposeParam = request.nextUrl.searchParams.get('purpose');
  const size = ALLOWED_SIZES.has(sizeParam) ? sizeParam : 512;
  const purpose: PwaIconPurpose = purposeParam === 'any' ? 'any' : 'maskable';

  return createIhsanIconResponse(size, {
    purpose,
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
