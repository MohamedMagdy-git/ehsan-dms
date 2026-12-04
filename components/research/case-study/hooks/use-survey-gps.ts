'use client';

import { useCallback, useState } from 'react';
import type { UnifiedMobileSurveyData } from '@/types';

export function useSurveyGps(
  setMobileSurvey: React.Dispatch<React.SetStateAction<UnifiedMobileSurveyData>>,
  showToast: (message: string) => void
) {
  const [isCapturingGps, setIsCapturingGps] = useState(false);

  const handleCaptureGps = useCallback(() => {
    if (!navigator.geolocation) {
      showToast('خاصية تحديد الموقع الجغرافي غير مدعومة في المتصفح');
      return;
    }
    setIsCapturingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMobileSurvey((prev) => ({
          ...prev,
          section5: {
            ...prev.section5,
            gpsLocation: {
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
            },
          },
        }));
        setIsCapturingGps(false);
        showToast('تم تحديد الموقع الجغرافي للبيت بنجاح');
      },
      () => {
        setIsCapturingGps(false);
        showToast('يرجى تفعيل الموقع الجغرافي في الجهاز');
      },
      { timeout: 8000 }
    );
  }, [setMobileSurvey, showToast]);

  const handleClearGps = useCallback(() => {
    setMobileSurvey((prev) => ({
      ...prev,
      section5: { ...prev.section5, gpsLocation: null },
    }));
  }, [setMobileSurvey]);

  return { isCapturingGps, handleCaptureGps, handleClearGps };
}
