'use client';

import React, { useCallback, useState } from 'react';
import { AlertCircle, Clock, Loader2, MapPin, Trash2 } from 'lucide-react';
import type { ResearcherGpsPoint } from '@/lib/researcher/case-mappers';
import { formatTimeArabicShort } from '@/lib/researcher/offline-queue';
import { VoiceDictationCard } from './voice-dictation-card';

export interface AddressGpsFieldProps {
  value: string;
  onChange: (val: string) => void;
  gpsLocation?: ResearcherGpsPoint;
  onGpsChange?: (gps: ResearcherGpsPoint | undefined) => void;
}

function mapGeoError(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return 'تم رفض إذن الموقع. يرجى السماح بتحديد الموقع من إعدادات المتصفح.';
    case err.POSITION_UNAVAILABLE:
      return 'إشارة الموقع ضعيفة حالياً. اقترب من مكان مفتوح وأعد المحاولة.';
    case err.TIMEOUT:
      return 'انتهى وقت انتظار إشارة GPS. يرجى المحاولة مرة أخرى.';
    default:
      return 'تعذر تحديد الموقع الجغرافي حالياً.';
  }
}

export function AddressGpsField({
  value,
  onChange,
  gpsLocation,
  onGpsChange,
}: AddressGpsFieldProps) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const handleCaptureGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('تحديد الموقع غير مدعوم في هذا المتصفح.');
      return;
    }
    setGpsError(null);
    setIsCapturing(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onGpsChange?.({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 0),
          capturedAt: new Date().toISOString(),
        });
        setIsCapturing(false);
        setGpsError(null);
      },
      (err) => {
        setIsCapturing(false);
        setGpsError(mapGeoError(err));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  }, [onGpsChange]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <MapPin
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#005756]"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="الحي، الشارع، رقم العقار وعلامة مميزة..."
          className="w-full h-13 pr-11 pl-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:border-[#005756] focus-visible:ring-2 focus-visible:ring-[#005756]/20 transition-colors"
        />
      </div>

      <VoiceDictationCard value={value} onChange={onChange} />

      <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex items-start gap-2 text-xs">
            <MapPin size={16} className="text-[#005756] shrink-0 mt-0.5" aria-hidden="true" />
            {gpsLocation ? (
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 tabular-nums block">
                  تم التقاط الموقع: ({gpsLocation.lat}, {gpsLocation.lng})
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                  {typeof gpsLocation.accuracy === 'number' && gpsLocation.accuracy > 0 && (
                    <span className="tabular-nums">الدقة: ±{gpsLocation.accuracy} متر</span>
                  )}
                  {gpsLocation.capturedAt && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock size={11} className="text-slate-400" aria-hidden="true" />
                      <span>{formatTimeArabicShort(gpsLocation.capturedAt)}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <span className="text-slate-600 font-medium">الموقع الجغرافي للبيت</span>
            )}
          </div>

          {gpsLocation && onGpsChange && (
            <button
              type="button"
              onClick={() => {
                setGpsError(null);
                onGpsChange(undefined);
              }}
              aria-label="حذف الموقع"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleCaptureGps}
          disabled={isCapturing}
          className="w-full h-11 rounded-xl bg-[#005756] hover:bg-[#004746] disabled:opacity-70 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {isCapturing ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <MapPin size={15} aria-hidden="true" />
          )}
          <span>
            {isCapturing
              ? 'جاري تحديد الموقع...'
              : gpsLocation
                ? 'تحديث موقع البيت (GPS)'
                : 'تحديد موقع البيت (GPS)'}
          </span>
        </button>

        {gpsError && (
          <div
            role="alert"
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-50/80 border border-rose-200 text-[11px] font-medium text-rose-700"
          >
            <AlertCircle size={13} className="shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}
      </div>
    </div>
  );
}
