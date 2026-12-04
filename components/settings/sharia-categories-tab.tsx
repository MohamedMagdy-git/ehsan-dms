'use client';

import React, { useState } from 'react';
import { Plus, Edit2, Tag, CheckCircle2, BookmarkCheck } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { ShariaCategoryColor, ShariaDonationCategory } from '@/types';
import { ShariaCategoryModal } from '@/components/settings/sharia-category-modal';

function getAutoShariaColor(name: string, index = 0): ShariaCategoryColor {
  const norm = (name || '').trim().toLowerCase();
  if (norm.includes('زكاة') || norm.includes('مال') || norm.includes('فطر')) return 'emerald';
  if (norm.includes('يتيم') || norm.includes('أيتام') || norm.includes('طفل')) return 'purple';
  if (norm.includes('علاج') || norm.includes('صحة') || norm.includes('دواء') || norm.includes('مريض') || norm.includes('عملية')) return 'rose';
  if (norm.includes('صدقة') || norm.includes('جارية') || norm.includes('وقف')) return 'teal';
  if (norm.includes('دين') || norm.includes('ديون') || norm.includes('غارم')) return 'amber';
  if (norm.includes('طعام') || norm.includes('إطعام') || norm.includes('غذاء') || norm.includes('وجبة') || norm.includes('كرتونة')) return 'cyan';
  if (norm.includes('سكن') || norm.includes('سقف') || norm.includes('مأوى') || norm.includes('ترميم')) return 'indigo';

  const PALETTE: ShariaCategoryColor[] = ['teal', 'emerald', 'indigo', 'purple', 'amber', 'cyan', 'rose'];
  return PALETTE[index % PALETTE.length];
}

export function ShariaCategoriesTab() {
  const { shariaCategories, addShariaCategory, updateShariaCategory, toggleShariaCategory } = useApp();
  const { toast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ShariaDonationCategory | null>(null);

  const activeCount = shariaCategories.filter((c) => c.isActive).length;
  const pausedCount = shariaCategories.length - activeCount;

  const handleOpenNew = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: ShariaDonationCategory) => {
    setEditingCategory(cat);
    setIsModalOpen(true);
  };

  const handleSave = ({ name, description }: { name: string; description: string }) => {
    const assignedColor =
      editingCategory?.color || getAutoShariaColor(name, shariaCategories.length);
    if (editingCategory) {
      updateShariaCategory(editingCategory.id, { name, description, color: assignedColor });
    } else {
      addShariaCategory({ name, description, color: assignedColor, isActive: true });
    }
    setIsModalOpen(false);
    toast.success(editingCategory ? 'تم تحديث بيانات المصرف الشرعي' : 'تمت إضافة المصرف الشرعي بنجاح');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-800">
            المصارف الشرعية وتوجيه التبرعات
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تحديد أبواب الصرف الشرعية وشروط كل باب ليظهر في شاشات تسجيل التبرعات.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-4 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        >
          <Plus size={16} className="shrink-0" />
          <span>إضافة مصرف جديد</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">إجمالي المصارف</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {shariaCategories.length}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">أبواب الصرف المسجلة بالمنظومة</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-500 shrink-0">
            <Tag size={18} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">المصارف المفعّلة</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {activeCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">متاحة للاختيار عند تسجيل تبرع</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-[var(--brand-primary)] shrink-0">
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">المصارف المتوقفة</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {pausedCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">مخفية مؤقتاً من التبرعات الجديدة</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-400 shrink-0">
            <BookmarkCheck size={18} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="font-bold text-slate-800 text-sm">قائمة المصارف الشرعية</h3>
          <span className="text-xs text-slate-500">
            يمكنك تفعيل أو إيقاف أي مصرف أو تعديل ضوابط الصرف
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200/80 text-slate-600 font-semibold">
                <th className="py-3 px-5 whitespace-nowrap">اسم المصرف</th>
                <th className="py-3 px-4">ضوابط وشروط الصرف</th>
                <th className="py-3 px-4 whitespace-nowrap">حالة التفعيل</th>
                <th className="py-3 px-5 text-center whitespace-nowrap">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shariaCategories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {cat.name}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-xs leading-relaxed max-w-md">
                    {cat.description || 'لا توجد شروط إضافية'}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={cat.isActive}
                      onClick={() => toggleShariaCategory(cat.id)}
                      className="inline-flex items-center gap-2.5 cursor-pointer rounded-lg p-1 -m-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
                      title={cat.isActive ? 'إيقاف تفعيل المصرف' : 'تفعيل المصرف'}
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center justify-start p-0.5 rounded-full transition-colors duration-150 ${
                          cat.isActive ? 'bg-[var(--brand-primary)]' : 'bg-slate-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                            cat.isActive ? '-translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                      <span className={`text-xs font-medium ${cat.isActive ? 'text-slate-800' : 'text-slate-500'}`}>
                        {cat.isActive ? 'مفعّل' : 'متوقف'}
                      </span>
                    </button>
                  </td>
                  <td className="py-3.5 px-5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(cat)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
                    >
                      <Edit2 size={13} className="text-slate-400 shrink-0" />
                      <span>تعديل</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ShariaCategoryModal
        isOpen={isModalOpen}
        editingCategory={editingCategory}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}
