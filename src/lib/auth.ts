import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createSessionClient } from '@/lib/supabase/server';
import type { Json, Tables } from '@/lib/supabase/database.types';

type SessionClient = Awaited<ReturnType<typeof createSessionClient>>;
export type Reviewer = Pick<Tables<'reviewers'>, 'name' | 'teams' | 'year_of_study'>;
/**
 * Admins run the whole dashboard. Reviewers review junior applications and help with the
 * hackathon; reviewers on the technical team also edit the site's content.
 */
export type StaffRole = 'admin' | 'reviewer';

/** Where each kind of staff lands after signing in. */
export const HOME: Record<StaffRole, string> = { admin: '/admin', reviewer: '/admin/applications' };

/** The signed-in user's dashboard role, or null if they have none. Row level security enforces the same split. */
export async function staffRoleOf(supabase: SessionClient, userId: string): Promise<{ role: StaffRole | null; reviewer: Reviewer | null }> {
  // One database call (public.staff_role). Until that function is live, the two separate calls below.
  const { data, error } = await supabase.rpc('staff_role');
  if (!error) return readStaffRole(data);
  if (error.code !== 'PGRST202') console.error('Staff role check failed:', error.code, error.message);
  const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin');
  if (adminError) console.error('Admin check failed:', adminError.code, adminError.message);
  if (isAdmin === true) return { role: 'admin', reviewer: null };
  const { data: reviewer } = await supabase.from('reviewers').select('name, teams, year_of_study').eq('user_id', userId).maybeSingle();
  return reviewer ? { role: 'reviewer', reviewer } : { role: null, reviewer: null };
}

function readStaffRole(value: Json): { role: StaffRole | null; reviewer: Reviewer | null } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { role: null, reviewer: null };
  if (value.role === 'admin') return { role: 'admin', reviewer: null };
  if (value.role !== 'reviewer' || typeof value.name !== 'string' || !Array.isArray(value.teams) || typeof value.year_of_study !== 'string') return { role: null, reviewer: null };
  return { role: 'reviewer', reviewer: { name: value.name, teams: value.teams as Reviewer['teams'], year_of_study: value.year_of_study } };
}

/** Reviewers on this team edit the site's content alongside admins. Mirrors public.is_content_editor(). */
export const CONTENT_TEAM = 'technical';

/** Whether this person may add, edit and delete events, announcements, stories, tech news, Instagram posts and videos. */
export function canEditContent(role: StaffRole | null, reviewer: Reviewer | null): boolean {
  return role === 'admin' || (role === 'reviewer' && !!reviewer?.teams.includes(CONTENT_TEAM));
}

/** What the dashboard needs to know about the signed-in account. */
export type SessionUser = { id: string; email?: string; user_metadata: Record<string, unknown> };

/**
 * The signed-in user and what they may do in the dashboard. Deduplicated per request.
 * getClaims checks the sign-in token's signature (with the project's public key, cached, so no
 * network call; projects still on a shared secret fall back to asking Supabase Auth, as before).
 * A removed admin or reviewer loses access at once anyway: their role is read fresh every time.
 */
export const getSession = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const user: SessionUser = { id: claims.sub, email: claims.email, user_metadata: claims.user_metadata ?? {} };
  const { role, reviewer } = await staffRoleOf(supabase, user.id);
  return { supabase, user, role, reviewer, isAdmin: role === 'admin', canEditContent: canEditContent(role, reviewer) };
});

/**
 * `live`: also ask Supabase Auth that the session is still open (not signed out or revoked
 * elsewhere), and use the account's current email and name. For code that acts with the server's
 * own key, where row level security no longer checks the caller, and for password changes. It
 * costs one network call, so ordinary pages, whose queries RLS checks anyway, skip it.
 */
type Options = { live?: boolean };

async function confirmLive<T extends { supabase: SessionClient; user: SessionUser }>(session: T): Promise<T> {
  const { data, error } = await session.supabase.auth.getUser();
  // A 4xx means the session was signed out, revoked or its account removed. Anything else (Auth
  // unreachable) is a fault, shown as the error page with "Try again", not as a sign-out.
  const ended = error ? (error.status ?? 0) >= 400 && (error.status ?? 0) < 500 : data.user?.id !== session.user.id;
  if (error && !ended) throw error;
  if (ended || !data.user) {
    // Clears the cookie where it can (Server Actions); pages cannot set cookies, hence ?expired.
    await session.supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    redirect('/admin/login?expired=1');
  }
  return { ...session, user: { id: data.user.id, email: data.user.email, user_metadata: data.user.user_metadata ?? {} } };
}

/**
 * Call at the top of every admin page and Server Action. Row level security
 * enforces the same rule in the database; this keeps everyone else out of the UI.
 * Reviewers are sent to the applications they can review.
 */
export async function requireAdmin({ live = false }: Options = {}) {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  if (session.role === 'reviewer') redirect(HOME.reviewer);
  if (!session.isAdmin) redirect('/admin/login?denied=1');
  return live ? confirmLive(session) : session;
}

/** For the pages every reviewer shares with admins: applications, the hackathon, the password page. */
export async function requireStaff({ live = false }: Options = {}) {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  if (!session.role) redirect('/admin/login?denied=1');
  const staff = { ...session, role: session.role };
  return live ? confirmLive(staff) : staff;
}

/**
 * For the content pages (events, announcements, stories, tech news, Instagram, videos):
 * admins and technical-team reviewers. Other reviewers go back to their applications.
 */
export async function requireContentEditor() {
  const session = await requireStaff();
  if (!session.canEditContent) redirect(HOME[session.role]);
  return session;
}

export type AdminSession = Awaited<ReturnType<typeof requireAdmin>>;
export type StaffSession = Awaited<ReturnType<typeof requireStaff>>;
