import Link from 'next/link';
import { requireStaff } from '@/lib/auth';

type Tab = 'teams' | 'queries' | 'settings';

/**
 * The hackathon's dashboard pages as tabs: the registered teams, the queries students
 * send from /hackathon (with how many wait for a reply), and, for admins, the settings.
 */
export async function HackathonTabs({ current }: { current: Tab }) {
  const { supabase, isAdmin } = await requireStaff();
  const { count } = await supabase.from('hackathon_questions').select('id', { count: 'exact', head: true }).eq('status', 'waiting');
  const tabs: { key: Tab; href: string; label: string; count?: number }[] = [
    { key: 'teams', href: '/admin/hackathon', label: 'Teams' },
    { key: 'queries', href: '/admin/hackathon/questions', label: 'Queries', count: count ?? 0 },
    ...(isAdmin ? [{ key: 'settings' as const, href: '/admin/hackathon/settings', label: 'Settings' }] : []),
  ];
  return (
    <nav className="admin-filters admin-tabs" aria-label="Hackathon">
      {tabs.map((tab) => (
        <Link key={tab.key} href={tab.href} aria-current={tab.key === current ? 'page' : undefined}>
          {tab.label}
          {tab.count ? <span title={`${tab.count} waiting for a reply`}>{tab.count}<span className="sr-only"> waiting for a reply</span></span> : null}
        </Link>
      ))}
    </nav>
  );
}
