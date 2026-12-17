import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/supabase/admin';
import { researcherFromDb, type ResearcherRow } from '@/lib/supabase/mappers/team-settings-mapper';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface UpdateResearcherBody {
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

function mapAuthUpdateError(message?: string): string {
  const lower = (message ?? '').toLowerCase();
  if (lower.includes('already') || lower.includes('registered') || lower.includes('exists')) {
    return 'هذا البريد الإلكتروني مستخدم بالفعل لحساب آخر';
  }
  if (lower.includes('password')) {
    return 'كلمة المرور غير صالحة، يجب أن تكون 6 أحرف على الأقل';
  }
  return 'تعذر تحديث بيانات حساب الدخول على الخادم';
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireActiveAdmin(request);
  if (!guard.ok) return guard.response;
  const { adminClient } = guard.context;

  const { id } = await context.params;
  const researcherId = typeof id === 'string' ? id.trim() : '';
  if (!researcherId || researcherId.length > 120) {
    return NextResponse.json({ error: 'معرّف الباحث غير صالح' }, { status: 400 });
  }

  let body: UpdateResearcherBody;
  try {
    body = (await request.json()) as UpdateResearcherBody;
  } catch {
    return NextResponse.json({ error: 'بيانات الطلب غير صالحة' }, { status: 400 });
  }

  const { data: existingData, error: existingErr } = await adminClient
    .from('researchers')
    .select('*')
    .eq('id', researcherId)
    .maybeSingle();

  if (existingErr || !existingData) {
    return NextResponse.json({ error: 'تعذر العثور على ملف الباحث المطلوب' }, { status: 404 });
  }
  const existing = existingData as ResearcherRow;

  const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name;
  const nextRoleTitle =
    typeof body.roleTitle === 'string' && body.roleTitle.trim() ? body.roleTitle.trim() : existing.role_title;
  const nextPhone = typeof body.phone === 'string' ? body.phone.trim() || 'غير مسجل' : existing.phone;
  const nextBio = typeof body.bio === 'string' && body.bio.trim() ? body.bio.trim() : existing.bio;
  const nextStatus: 'active' | 'inactive' =
    body.status === 'inactive' || body.status === 'active'
      ? body.status
      : existing.status === 'inactive'
        ? 'inactive'
        : 'active';

  const cleanedDistricts = Array.isArray(body.assignedDistricts)
    ? body.assignedDistricts
        .filter((d): d is string => typeof d === 'string')
        .map((d) => d.trim())
        .filter(Boolean)
    : existing.assigned_districts;
  const finalDistricts = cleanedDistricts && cleanedDistricts.length > 0 ? cleanedDistricts : ['نطاق عام'];

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : undefined;
  if (rawEmail && rawEmail !== 'غير مسجل' && !EMAIL_PATTERN.test(rawEmail)) {
    return NextResponse.json({ error: 'صيغة البريد الإلكتروني غير صحيحة' }, { status: 400 });
  }
  const nextEmail = rawEmail !== undefined ? rawEmail || existing.email : existing.email;

  const rawPassword = typeof body.password === 'string' ? body.password : body.loginPassword;
  const nextPassword = typeof rawPassword === 'string' ? rawPassword.trim() : '';
  if (nextPassword.length > 0 && nextPassword.length < 6) {
    return NextResponse.json({ error: 'يرجى تعيين كلمة مرور من 6 أحرف على الأقل' }, { status: 400 });
  }

  const { data: linkedProfile } = await adminClient
    .from('profiles')
    .select('id, email')
    .eq('researcher_id', researcherId)
    .maybeSingle();

  const hasValidNextEmail = Boolean(nextEmail && EMAIL_PATTERN.test(nextEmail));

  if (linkedProfile?.id) {
    const authPayload: {
      email?: string;
      password?: string;
      ban_duration: string;
      user_metadata: { name: string; role: 'researcher' };
    } = {
      ban_duration: nextStatus === 'inactive' ? '876000h' : 'none',
      user_metadata: { name: nextName, role: 'researcher' },
    };
    if (hasValidNextEmail && nextEmail !== String(linkedProfile.email ?? '').toLowerCase()) {
      authPayload.email = nextEmail;
    }
    if (nextPassword.length >= 6) authPayload.password = nextPassword;

    const { error: authUpdateErr } = await adminClient.auth.admin.updateUserById(
      linkedProfile.id,
      authPayload
    );
    if (authUpdateErr) {
      return NextResponse.json({ error: mapAuthUpdateError(authUpdateErr.message) }, { status: 400 });
    }

    const { error: profileUpdateErr } = await adminClient
      .from('profiles')
      .update({
        name: nextName,
        email: nextEmail,
        phone: nextPhone === 'غير مسجل' ? null : nextPhone,
        title: nextRoleTitle,
        avatar_initial: nextName.charAt(0) || 'ب',
        assigned_districts: finalDistricts,
        is_active: nextStatus === 'active',
      })
      .eq('id', linkedProfile.id);

    if (profileUpdateErr) {
      return NextResponse.json({ error: 'تعذر تحديث صلاحيات الباحث في قاعدة البيانات' }, { status: 500 });
    }
  } else if (hasValidNextEmail && nextPassword.length >= 6) {
    const { data: createdAuth, error: createErr } = await adminClient.auth.admin.createUser({
      email: nextEmail,
      password: nextPassword,
      email_confirm: true,
      user_metadata: { name: nextName, role: 'researcher' },
      ...(nextStatus === 'inactive' ? { ban_duration: '876000h' } : {}),
    });
    if (createErr || !createdAuth?.user) {
      return NextResponse.json({ error: mapAuthUpdateError(createErr?.message) }, { status: 400 });
    }

    const { error: linkErr } = await adminClient.from('profiles').upsert(
      {
        id: createdAuth.user.id,
        name: nextName,
        email: nextEmail,
        phone: nextPhone === 'غير مسجل' ? null : nextPhone,
        role: 'researcher',
        title: nextRoleTitle,
        badge_label: 'باحث ميداني',
        avatar_initial: nextName.charAt(0) || 'ب',
        researcher_id: researcherId,
        assigned_districts: finalDistricts,
        is_active: nextStatus === 'active',
      },
      { onConflict: 'id' }
    );
    if (linkErr) {
      await adminClient.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json({ error: 'تعذر ربط حساب الدخول الجديد بملف الباحث' }, { status: 500 });
    }
  }

  const { data: updatedResearcher, error: updateErr } = await adminClient
    .from('researchers')
    .update({
      name: nextName,
      role_title: nextRoleTitle,
      phone: nextPhone,
      email: nextEmail,
      assigned_districts: finalDistricts,
      bio: nextBio,
      status: nextStatus,
    })
    .eq('id', researcherId)
    .select('*')
    .single();

  if (updateErr || !updatedResearcher) {
    return NextResponse.json({ error: 'تعذر حفظ تعديلات ملف الباحث' }, { status: 500 });
  }

  return NextResponse.json({
    researcher: researcherFromDb(updatedResearcher as ResearcherRow),
    passwordUpdated: nextPassword.length >= 6,
  });
}
