import { ImageResponse } from 'next/og';

export type PwaIconPurpose = 'any' | 'maskable';

const IHSAN_ARC_PATH =
  'M232.21,1383.64C93.57,1023.47,267.89,738.16,660.45,732.71c285.91-4,636.09,28.9,721.48-420.19-306,298-599.84,90.91-966.34,191.27-448.79,122.92-570.8,649.36-183.38,879.85';
const IHSAN_DOT_PATH =
  'M526.16,7.39C641.1-23.4,759.24,44.81,790,159.75S752.62,392.82,637.69,423.62s-233.08-37.4-263.88-152.34S411.22,38.19,526.16,7.39';

export function createIhsanIconResponse(
  size: number,
  init?: { headers?: HeadersInit; purpose?: PwaIconPurpose }
) {
  const purpose = init?.purpose ?? 'maskable';
  // Maskable icons keep ~23% safe-zone padding so circular/squircle crops never clip the emblem
  const ratio = purpose === 'maskable' ? 0.54 : 0.64;
  const logoSize = Math.round(size * ratio);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#005756',
        }}
      >
        <svg
          width={logoSize}
          height={logoSize}
          viewBox="0 0 1381.93 1383.64"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d={IHSAN_ARC_PATH} fill="#FFFFFF" fillRule="evenodd" />
          <path d={IHSAN_DOT_PATH} fill="#FFFFFF" fillRule="evenodd" />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: init?.headers,
    }
  );
}
