import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Overview' };

export default async function OverviewPage() {
  const { supabase } = await requireAdmin();
  const countOnly = { count: 'exact', head: true } as const;
  const [members, hiddenMembers, stories, announcements, drafts, events, domains, news, applications, pendingApplications] = await Promise.all([
    supabase.from('members').select('*', countOnly).eq('is_published', true),
    supabase.from('members').select('*', countOnly).eq('is_published', false),
    supabase.from('stories').select('*', countOnly).eq('is_published', true),
    supabase.from('announcements').select('*', countOnly).eq('is_published', true),
    supabase.from('announcements').select('*', countOnly).eq('is_published', false),
    supabase.from('events').select('*', countOnly).eq('is_published', true),
    supabase.from('domains').select('*', countOnly),
    supabase.from('tech_news').select('week_of').eq('is_published', true).order('week_of', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('applications').select('*', countOnly),
    supabase.from('applications').select('*', countOnly).eq('status', 'pending'),
  ]);

  const cards = [
    { href: '/admin/members', label: 'Members', value: members.count, note: hiddenMembers.count ? `${hiddenMembers.count} hidden` : 'Faculty and students' },
    { href: '/admin/announcements', label: 'Announcements', value: announcements.count, note: drafts.count ? `${drafts.count} draft` : 'Shown under Gather' },
    { href: '/admin/events', label: 'Events', value: events.count, note: 'Past and coming up' },
    { href: '/admin/stories', label: 'Stories', value: stories.count, note: 'In the reading list' },
    { href: '/admin/news', label: 'Tech news', value: news.data ? formatDate(news.data.week_of).replace(/ \d{4}$/, '') : '—', note: news.data ? 'Latest week shown' : 'Nothing this week yet' },
    { href: '/admin/domains', label: 'Domains', value: domains.count, note: 'Under Explore the stack' },
    { href: '/admin/applications', label: 'Applications', value: applications.count, note: pendingApplications.count ? `${pendingApplications.count} to review` : 'From the JOIN TES form' },
  ];

  return (
    <>
      <PageHeader title="Site content" description="Everything here is live on the public site as soon as you save it." />
      <div className="admin-stats">
        {cards.map((card) => (
          <Link key={card.href} className="admin-stat" href={card.href}>
            <span className="admin-stat-label">{card.label}</span>
            <strong>{card.value ?? '—'}</strong>
            <small>{card.note}</small>
          </Link>
        ))}
      </div>
      <section className="admin-panel">
        <h2>Common tasks</h2>
        <ul className="admin-task-list">
          <li><Link href="/admin/members/new">Add a faculty coordinator or student member</Link></li>
          <li><Link href="/admin/announcements/new">Post an announcement</Link></li>
          <li><Link href="/admin/events/new">Add an event, past or coming up</Link></li>
          <li><Link href="/admin/stories/new">Add a Medium story to the reading list</Link></li>
          <li><Link href="/admin/news/new">Add a link to this week’s tech news</Link></li>
          <li><Link href="/admin/instagram/new">Show an Instagram post under Gather</Link></li>
          <li><Link href="/admin/videos/new">Add a YouTube video under Learn</Link></li>
          <li><Link href="/admin/github">Choose the repositories and contributors under Build</Link></li>
          <li><Link href="/admin/settings">Update social and contact links</Link></li>
          <li><Link href="/admin/applications">Review applications from the JOIN TES form</Link></li>
        </ul>
      </section>
    </>
  );
}
