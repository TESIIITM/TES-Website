import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createSessionClient } from '@/lib/supabase/server';
import type { Tables } from '@/lib/supabase/database.types';

type SessionClient = Awaited<ReturnType<typeof createSessionClient>>;
export type Reviewer = Pick<Tables<'reviewers'>, 'name' | 'teams' | 'year_of_study'>;
/** Admins run the whole dashboard. Reviewers see only junior applications for their teams. */
export type StaffRole = 'admin' | 'reviewer';

/** Where each kind of staff lands after signing in. */
export const HOME: Record<StaffRole, string> = { admin: '/admin', reviewer: '/admin/applications' };

/** The signed-in user's dashboard role, or null if they have none. Row level security enforces the same split. */
export async function staffRoleOf(supabase: SessionClient, userId: string): Promise<{ role: StaffRole | null; reviewer: Reviewer | null }> {
  const { data: isAdmin, error } = await supabase.rpc('is_admin');
  if (error) console.error('Admin check failed:', error.code, error.message);
  if (isAdmin === true) return { role: 'admin', reviewer: null };
  const { data: reviewer } = await supabase.from('reviewers').select('name, teams, year_of_study').eq('user_id', userId).maybeSingle();
  return reviewer ? { role: 'reviewer', reviewer } : { role: null, reviewer: null };
}

/** The signed-in user and what they may do in the dashboard. Deduplicated per request. */
export const getSession = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSessionClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { role, reviewer } = await staffRoleOf(supabase, user.id);
  return { supabase, user, role, reviewer, isAdmin: role === 'admin' };
});

/**
 * Call at the top of every admin page and Server Action. Row level security
 * enforces the same rule in the database; this keeps everyone else out of the UI.
 * Reviewers are sent to the applications they can review.
 */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  if (session.role === 'reviewer') redirect(HOME.reviewer);
  if (!session.isAdmin) redirect('/admin/login?denied=1');
  return session;
}

/** For the pages reviewers share with admins: applications and the password page. */
export async function requireStaff() {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  if (!session.role) redirect('/admin/login?denied=1');
  return { ...session, role: session.role };
}

export type AdminSession = Awaited<ReturnType<typeof requireAdmin>>;
export type StaffSession = Awaited<ReturnType<typeof requireStaff>>;
