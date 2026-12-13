export interface CompressedImageResult {
  id: string;
  name: string;
  dataUrl: string;
  size: number;
  originalSize: number;
  type: string;
  width: number;
  height: number;
  capturedAt: string;
}

export interface CompressImageOptions {
  maxWidth?: number;
  quality?: number;
}

const DEFAULT_MAX_WIDTH = 1200;
const DEFAULT_JPEG_QUALITY = 0.72;

export function formatBytesArabic(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'مرفق';
  if (bytes < 1024) return `${bytes} بايت`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} ك.ب`;
  return `${(kb / 1024).toFixed(1)} م.ب`;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function toJpegFileName(originalName: string): string {
  const trimmed = originalName.trim() || 'document';
  const dotIdx = trimmed.lastIndexOf('.');
  const base = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  return `${base}.jpg`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة ملف الصورة'));
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر معالجة الصورة المرفقة'));
    img.src = src;
  });
}

/**
 * ضغط صور المستندات في المتصفح عبر HTML5 Canvas
 * بأقصى عرض 1200px وجودة JPEG 0.72 قبل الحفظ في الاستمارة أو localStorage.
 */
export async function compressDocumentImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImageResult> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('ضغط الصور متاح داخل المتصفح فقط');
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP)');
  }

  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const quality = options.quality ?? DEFAULT_JPEG_QUALITY;
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadHtmlImage(rawDataUrl);

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة أداة ضغط الصور في المتصفح');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  const compressedSize = estimateDataUrlBytes(compressedDataUrl);

  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: toJpegFileName(file.name),
    dataUrl: compressedDataUrl,
    size: compressedSize,
    originalSize: file.size,
    type: 'image/jpeg',
    width: targetWidth,
    height: targetHeight,
    capturedAt: new Date().toISOString(),
  };
}
