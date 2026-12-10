'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { BeneficiaryCase, MockAttachment } from '@/types';
import { ResearcherSelect } from '@/components/cases/researcher-select';
import { CustomSelect } from '@/components/ui/custom-select';
import { ModalPortal } from '@/components/ui/modal-portal';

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

  return (
    <>
      {showExceptionDialog && (
        <ModalPortal>
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden">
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
                className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20"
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
                  className="px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 text-white font-bold rounded-lg cursor-pointer"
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
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden">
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
                  className="px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 text-white font-bold rounded-lg cursor-pointer"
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
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-base">إضافة مستند جديد</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  إرفاق ورقة أو مستند لملف الحالة
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseAddAttachment}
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
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20"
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

                <div className="space-y-1">
                  <label className="text-slate-700 font-semibold">اسم الملف</label>
                  <input
                    type="text"
                    value={attachmentFileName}
                    onChange={(e) => setAttachmentFileName(e.target.value)}
                    placeholder="medical_report.pdf"
                    className="w-full p-2 border border-slate-200 rounded-lg tabular-nums text-xs focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 text-xs pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onCloseAddAttachment}
                  className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!attachmentTitle.trim()) return;
                    onAddAttachment({
                      title: attachmentTitle.trim(),
                      category: attachmentCategory,
                      fileName: attachmentFileName.trim() || `${attachmentCategory}_doc.pdf`,
                      fileSize: '1.2 MB',
                      uploadDate: new Date().toISOString().split('T')[0],
                    });
                    setAttachmentTitle('');
                    setAttachmentFileName('');
                    onCloseAddAttachment();
                  }}
                  disabled={!attachmentTitle.trim()}
                  className="px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 text-white font-bold rounded-lg cursor-pointer"
                >
                  حفظ المستند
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
