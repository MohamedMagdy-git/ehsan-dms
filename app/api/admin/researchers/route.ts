import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/supabase/admin';
import { researcherFromDb, type ResearcherRow } from '@/lib/supabase/mappers/team-settings-mapper';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_BIO =
  'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.';

interface CreateResearcherBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  loginPassword?: unknown;
  phone?: unknown;
  assignedDistricts?: unknown;
  roleTitle?: unknown;
  bio?: unknown;
  status?: unknown;
}

function mapAuthErrorArabic(message?: string): string {
  const lower = (message ?? '').toLowerCase();
  if (lower.includes('already') || lower.includes('registered') || lower.includes('exists')) {
    return 'هذا البريد الإلكتروني مسجل بالفعل لحساب آخر في المنظومة';
  }
  if (lower.includes('password')) {
    return 'كلمة المرور غير صالحة، يجب أن تكون 6 أحرف على الأقل';
  }
  return 'تعذر إنشاء حساب الدخول للباحث، يرجى المحاولة مرة أخرى';
}

function sanitizeDistricts(raw: unknown): string[] {
  if (!Array.isArray(raw)) return ['نطاق عام'];
  const cleaned = raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : ['نطاق عام'];
}

export async function POST(request: Request) {
  const guard = await requireActiveAdmin(request);
  if (!guard.ok) return guard.response;
  const { adminClient } = guard.context;

  let body: CreateResearcherBody;
  try {
    body = (await request.json()) as CreateResearcherBody;
  } catch {
    return NextResponse.json({ error: 'بيانات الطلب غير صالحة' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const rawPassword = typeof body.password === 'string' ? body.password : body.loginPassword;
  const password = typeof rawPassword === 'string' ? rawPassword.trim() : '';
  const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : 'غير مسجل';
  const roleTitle =
    typeof body.roleTitle === 'string' && body.roleTitle.trim()
      ? body.roleTitle.trim()
      : 'باحث ميداني معتمد';
  const bio = typeof body.bio === 'string' && body.bio.trim() ? body.bio.trim() : DEFAULT_BIO;
  const status: 'active' | 'inactive' = body.status === 'inactive' ? 'inactive' : 'active';
  const assignedDistricts = sanitizeDistricts(body.assignedDistricts);

  if (!name) {
    return NextResponse.json({ error: 'يرجى إدخال اسم الباحث' }, { status: 400 });
  }
  if (!email || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: 'يرجى إدخال بريد إلكتروني صحيح للباحث' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: 'يرجى تعيين كلمة مرور من 6 أحرف على الأقل' },
      { status: 400 }
    );
  }

  const { data: createdAuth, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, role: 'researcher' },
    ...(status === 'inactive' ? { ban_duration: '876000h' } : {}),
  });

  if (authError || !createdAuth?.user) {
    return NextResponse.json({ error: mapAuthErrorArabic(authError?.message) }, { status: 400 });
  }

  const authUserId = createdAuth.user.id;
  const researcherId = `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const today = new Date().toISOString().split('T')[0];

  const researcherRow: ResearcherRow = {
    id: researcherId,
    name,
    role_title: roleTitle,
    phone,
    email,
    assigned_districts: assignedDistricts,
    joined_date: today,
    total_visits_conducted: 0,
    active_assigned_cases_count: 0,
    pending_visits_count: 0,
    completion_rate: 100,
    bio,
    status,
  };

  const { data: insertedResearcher, error: researcherErr } = await adminClient
    .from('researchers')
    .insert(researcherRow)
    .select('*')
    .single();

  if (researcherErr || !insertedResearcher) {
    await adminClient.auth.admin.deleteUser(authUserId);
    return NextResponse.json(
      { error: 'تعذر حفظ ملف الباحث في قاعدة البيانات، تم التراجع عن إنشاء الحساب' },
      { status: 500 }
    );
  }

  const { error: profileErr } = await adminClient.from('profiles').upsert(
    {
      id: authUserId,
      name,
      email,
      phone: phone === 'غير مسجل' ? null : phone,
      role: 'researcher',
      title: roleTitle,
      badge_label: 'باحث ميداني',
      avatar_initial: name.charAt(0) || 'ب',
      researcher_id: researcherId,
      assigned_districts: assignedDistricts,
      is_active: status === 'active',
    },
    { onConflict: 'id' }
  );

  if (profileErr) {
    await adminClient.from('researchers').delete().eq('id', researcherId);
    await adminClient.auth.admin.deleteUser(authUserId);
    return NextResponse.json(
      { error: 'تعذر ربط صلاحيات حساب الباحث، تم التراجع عن العملية بالكامل' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { researcher: researcherFromDb(insertedResearcher as ResearcherRow) },
    { status: 201 }
  );
}
