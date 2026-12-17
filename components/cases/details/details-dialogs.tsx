'use client';

import React, { useState } from 'react';
import { FileText, Loader2, Upload, X } from 'lucide-react';
import type { BeneficiaryCase, MockAttachment } from '@/types';
import { ResearcherSelect } from '@/components/cases/researcher-select';
import { CustomSelect } from '@/components/ui/custom-select';
import { ModalPortal } from '@/components/ui/modal-portal';
import { compressDocumentImage, formatBytesArabic } from '@/utils/image-compressor';
import { MAX_MEDIA_FILE_BYTES, uploadCaseMediaFile } from '@/lib/supabase/storage';

interface DetailsDialogsProps {
  currentCase: BeneficiaryCase;
  showExceptionDialog: boolean;
  onCloseException: () => void;
  onApproveException: (reason: string) => void;
  showReassignDialog: boolean;
  onCloseReassign: () => void;
  onReassignResearcher: (researcherName: string) => void;
  showAddAttachmentDialog: boolean;
  onCloseAddAttachment: () => void;
  onAddAttachment: (attachment: Omit<MockAttachment, 'id'>) => void;
}

export function DetailsDialogs({
  currentCase,
  showExceptionDialog,
  onCloseException,
  onApproveException,
  showReassignDialog,
  onCloseReassign,
  onReassignResearcher,
  showAddAttachmentDialog,
  onCloseAddAttachment,
  onAddAttachment,
}: DetailsDialogsProps) {
  const [exceptionReasonInput, setExceptionReasonInput] = useState('');
  const [newResearcherInput, setNewResearcherInput] = useState(
    currentCase.assignedResearcher || ''
  );
  const [attachmentTitle, setAttachmentTitle] = useState('');
  const [attachmentCategory, setAttachmentCategory] = useState<
    'national_id' | 'medical_report' | 'income_proof' | 'field_video'
  >('medical_report');
  const [attachmentFileName, setAttachmentFileName] = useState('');
  const [attachmentFileSize, setAttachmentFileSize] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const resetAttachmentForm = () => {
    setAttachmentTitle('');
    setAttachmentFileName('');
    setAttachmentFileSize('');
    setAttachmentUrl('');
    setUploadError(null);
  };

  const handleCloseAddAttachment = () => {
    resetAttachmentForm();
    onCloseAddAttachment();
  };

  const handleSelectAttachmentFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    if (file.size > MAX_MEDIA_FILE_BYTES) {
      setUploadError('حجم الملف يتجاوز الحد الأقصى المسموح به (15 ميجابايت)');
      return;
    }

    setIsUploadingFile(true);
    try {
      let finalName = file.name;
      let finalSize = file.size;
      let persistedUrl = '';

      if (file.type.startsWith('image/')) {
        const compressed = await compressDocumentImage(file, { maxWidth: 1200, quality: 0.72 });
        finalName = compressed.name;
        finalSize = compressed.size;
        persistedUrl = await uploadCaseMediaFile(
          currentCase.id,
          compressed.dataUrl,
          'attachments',
          compressed.name
        );
      } else {
        persistedUrl = await uploadCaseMediaFile(currentCase.id, file, 'attachments', file.name);
      }

      setAttachmentFileName(finalName);
      setAttachmentFileSize(formatBytesArabic(finalSize));
      setAttachmentUrl(persistedUrl);
      if (!attachmentTitle.trim()) {
        setAttachmentTitle(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذر رفع الملف، يرجى المحاولة مرة أخرى');
    } finally {
      setIsUploadingFile(false);
    }
  };

  return (
    <>
      {showExceptionDialog && (
        <ModalPortal>
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    موافقة استثنائية لصرف المساعدة
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    اعتماد مؤقت لحين استكمال باقي الأوراق
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseException}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  يمكن اعتماد الحالة استثنائياً مؤقتاً لحين استكمال المرفقات الناقصة. اكتب سبب
                  الموافقة الاستثنائية:
                </p>
                <textarea
                  rows={3}
                  value={exceptionReasonInput}
                  onChange={(e) => setExceptionReasonInput(e.target.value)}
                  placeholder="مثال: حالة مرضية حرجة وجاري استكمال باقي التقارير..."
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/20"
                />
                <div className="flex justify-end gap-2 text-xs pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onCloseException}
                    className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-semibold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!exceptionReasonInput.trim()) return;
                      onApproveException(exceptionReasonInput.trim());
                      setExceptionReasonInput('');
                    }}
                    disabled={!exceptionReasonInput.trim()}
                    className="px-4 py-2 bg-[#005756] hover:bg-[#004746] disabled:opacity-50 text-white font-bold rounded-lg cursor-pointer"
                  >
                    تأكيد الموافقة
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {showReassignDialog && (
        <ModalPortal>
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800 text-base">تغيير الباحث المسؤول</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    تحديد الباحث للزيارة والمتابعة الدورية
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseReassign}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <ResearcherSelect
                  value={newResearcherInput}
                  onChange={setNewResearcherInput}
                  label="اختيار الباحث الميداني"
                  required
                />
                <div className="flex justify-end gap-2 text-xs pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onCloseReassign}
                    className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-semibold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newResearcherInput.trim()) return;
                      onReassignResearcher(newResearcherInput.trim());
                    }}
                    disabled={!newResearcherInput.trim()}
                    className="px-4 py-2 bg-[#005756] hover:bg-[#004746] disabled:opacity-50 text-white font-bold rounded-lg cursor-pointer"
                  >
                    حفظ الباحث
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {showAddAttachmentDialog && (
        <ModalPortal>
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800 text-base">إضافة مستند جديد</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    إرفاق ورقة أو مستند لملف الحالة
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseAddAttachment}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-slate-700 font-semibold">اسم المستند أو الوصف *</label>
                    <input
                      type="text"
                      value={attachmentTitle}
                      onChange={(e) => setAttachmentTitle(e.target.value)}
                      placeholder="مثال: روشتة علاج شهر أكتوبر"
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/20"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-700 font-semibold">نوع المستند</label>
                    <CustomSelect
                      size="sm"
                      value={attachmentCategory}
                      onChange={(val) => setAttachmentCategory(val as typeof attachmentCategory)}
                      options={[
                        { value: 'medical_report', label: 'تقرير طبي أو روشتة علاج' },
                        { value: 'national_id', label: 'بطاقة رقم قومي أو شهادة ميلاد' },
                        { value: 'income_proof', label: 'برنت تأمينات أو مفردات مرتب' },
                        { value: 'field_video', label: 'مرفق معاينة ميدانية' },
                      ]}
                      ariaLabel="نوع المستند"
                      triggerClassName="rounded-lg text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-700 font-semibold">ملف المستند</label>
                    <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:border-[#005756] hover:bg-slate-50 transition-colors cursor-pointer">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#005756] shrink-0">
                          {isUploadingFile ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : attachmentFileName ? (
                            <FileText size={16} />
                          ) : (
                            <Upload size={16} />
                          )}
                        </div>
                        <div className="min-w-0 text-right">
                          <span className="block font-semibold text-slate-800 truncate">
                            {isUploadingFile
                              ? 'جاري تجهيز ورفع الملف...'
                              : attachmentFileName || 'اختر صورة أو ملف PDF'}
                          </span>
                          <span className="block text-[11px] text-slate-500 tabular-nums">
                            {attachmentFileSize || 'بحد أقصى 15 ميجابايت'}
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[#005756] font-semibold text-[11px] shrink-0">
                        {attachmentFileName ? 'تغيير' : 'اختيار ملف'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        disabled={isUploadingFile}
                        onChange={(e) => {
                          void handleSelectAttachmentFile(e);
                        }}
                      />
                    </label>
                    {uploadError && (
                      <p role="alert" className="text-[11px] font-medium text-slate-700">
                        {uploadError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 text-xs pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleCloseAddAttachment}
                    className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-semibold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!attachmentTitle.trim() || isUploadingFile) return;
                      onAddAttachment({
                        title: attachmentTitle.trim(),
                        category: attachmentCategory,
                        fileName: attachmentFileName.trim() || `${attachmentCategory}_doc.pdf`,
                        fileSize: attachmentFileSize || '—',
                        uploadDate: new Date().toISOString().split('T')[0],
                        url: attachmentUrl || undefined,
                      });
                      resetAttachmentForm();
                      onCloseAddAttachment();
                    }}
                    disabled={!attachmentTitle.trim() || isUploadingFile}
                    className="px-4 py-2 bg-[#005756] hover:bg-[#004746] disabled:opacity-50 text-white font-bold rounded-lg cursor-pointer"
                  >
                    {isUploadingFile ? 'جاري الرفع...' : 'حفظ المستند'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
