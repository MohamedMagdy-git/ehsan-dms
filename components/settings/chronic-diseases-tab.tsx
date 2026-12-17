'use client';

import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Activity, CheckCircle2, Sliders } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { ChronicDiseaseConfig } from '@/types';
import { ChronicDiseaseModal } from '@/components/settings/chronic-disease-modal';

export function ChronicDiseasesTab() {
  const {
    chronicDiseases,
    addChronicDisease,
    updateChronicDisease,
    toggleChronicDisease,
    deleteChronicDisease,
  } = useApp();
  const { toast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDisease, setEditingDisease] = useState<ChronicDiseaseConfig | null>(null);

  const activeCount = chronicDiseases.filter((d) => d.isActive).length;
  const avgCost =
    chronicDiseases.length > 0
      ? Math.round(
          chronicDiseases.reduce((sum, d) => sum + (Number(d.defaultMonthlyCost) || 0), 0) /
            chronicDiseases.length
        )
      : 0;

  const handleOpenNew = () => {
    setEditingDisease(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (disease: ChronicDiseaseConfig) => {
    setEditingDisease(disease);
    setIsModalOpen(true);
  };

  const handleSave = (data: { name: string; defaultMonthlyCost: number }) => {
    if (editingDisease) {
      updateChronicDisease(editingDisease.id, data);
      toast.success(`تم تحديث بيانات "${data.name}" بنجاح`);
    } else {
      addChronicDisease({ ...data, isActive: true });
      toast.success(`تمت إضافة "${data.name}" لقائمة الأمراض المزمنة`);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-800">
            قائمة الأمراض المزمنة والتكاليف التقديرية
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            إدارة الأمراض التي تظهر تلقائياً في استمارة البحث الميداني (بطاقات أفراد الأسرة) مع متوسط تكلفة العلاج الشهرية.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-4 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        >
          <Plus size={16} className="shrink-0" />
          <span>إضافة مرض مزمن</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">إجمالي الأمراض المسجلة</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {chronicDiseases.length}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">مدرجة بقائمة الاستمارة الميدانية</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-500 shrink-0">
            <Activity size={18} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">الأمراض المفعّلة</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {activeCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">متاحة للاختيار الفوري للباحثين</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-[var(--brand-primary)] shrink-0">
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">متوسط التكلفة التقديرية</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {avgCost.toLocaleString('en-US')} ج.م
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">تُملأ تلقائياً مع قابلية التعديل</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-400 shrink-0">
            <Sliders size={18} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="font-bold text-slate-800 text-sm">جدول الأمراض المزمنة وتكاليفها</h3>
          <span className="text-xs text-slate-500">
            أي تعديل ينعكس مباشرة في خطوة أفراد الأسرة داخل البحث الميداني
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200/80 text-slate-600 font-semibold">
                <th className="py-3 px-5 whitespace-nowrap">مسمى المرض / الحالة المزمنة</th>
                <th className="py-3 px-4 whitespace-nowrap">متوسط التكلفة الشهرية</th>
                <th className="py-3 px-4 whitespace-nowrap">حالة التفعيل</th>
                <th className="py-3 px-5 text-center whitespace-nowrap">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {chronicDiseases.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-5 text-center text-xs text-slate-500">
                    لا توجد عناصر مسجلة حالياً
                  </td>
                </tr>
              ) : (
                chronicDiseases.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {d.name}
                  </td>
                  <td className="py-3.5 px-4 font-bold tabular-nums text-[var(--brand-primary)] whitespace-nowrap">
                    {d.defaultMonthlyCost.toLocaleString('en-US')} ج.م / شهر
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={d.isActive}
                      onClick={() => {
                        toggleChronicDisease(d.id);
                        toast.info(`${d.isActive ? 'تم إيقاف' : 'تم تفعيل'} "${d.name}"`);
                      }}
                      className="inline-flex items-center gap-2.5 cursor-pointer rounded-lg p-1 -m-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center justify-start p-0.5 rounded-full transition-colors duration-150 ${
                          d.isActive ? 'bg-[var(--brand-primary)]' : 'bg-slate-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                            d.isActive ? '-translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          d.isActive ? 'text-slate-800' : 'text-slate-500'
                        }`}
                      >
                        {d.isActive ? 'مفعّل' : 'متوقف'}
                      </span>
                    </button>
                  </td>
                  <td className="py-3.5 px-5 text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(d)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Edit2 size={13} className="text-slate-400 shrink-0" />
                        <span>تعديل</span>
                      </button>
                      {chronicDiseases.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteChronicDisease(d.id);
                            toast.info(`تم حذف "${d.name}" من القائمة`);
                          }}
                          className="p-1.5 bg-white hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ChronicDiseaseModal
        isOpen={isModalOpen}
        editingDisease={editingDisease}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}
