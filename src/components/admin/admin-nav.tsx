'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, CalendarDays, Compass, FolderGit2, History, Images, Inbox, KeyRound, LayoutGrid, Link2, Megaphone, Menu, Newspaper, SquarePlay, Trophy, Users, X, type LucideIcon } from 'lucide-react';
import type { StaffRole } from '@/lib/auth';
import { navCounts } from '@/app/admin/actions';

type Counts = Awaited<ReturnType<typeof navCounts>>;

/** `reviewers`: every reviewer sees it. `editors`: technical-team reviewers see it too. Otherwise admins only. */
const items: { href: string; label: string; icon: LucideIcon; reviewers?: true; editors?: true; count?: keyof Counts }[] = [
  { href: '/admin', label: 'Overview', icon: LayoutGrid },
  { href: '/admin/members', label: 'Members', icon: Users },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone, editors: true },
  { href: '/admin/events', label: 'Events', icon: CalendarDays, editors: true },
  { href: '/admin/stories', label: 'Stories', icon: BookOpen, editors: true },
  { href: '/admin/news', label: 'Tech news', icon: Newspaper, editors: true },
  { href: '/admin/instagram', label: 'Instagram', icon: Images, editors: true },
  { href: '/admin/videos', label: 'Videos', icon: SquarePlay, editors: true },
  { href: '/admin/domains', label: 'Domains', icon: Compass },
  { href: '/admin/github', label: 'GitHub', icon: FolderGit2 },
  { href: '/admin/settings', label: 'Links', icon: Link2 },
  { href: '/admin/applications', label: 'Applications', icon: Inbox, reviewers: true, count: 'applications' },
  { href: '/admin/hackathon', label: 'Hackathon', icon: Trophy, reviewers: true, count: 'hackathon' },
  { href: '/admin/team', label: 'Team access', icon: KeyRound },
  { href: '/admin/activity', label: 'Activity', icon: History },
];

type Props = { role: StaffRole; canEditContent: boolean; counts: Promise<Counts>; brand: ReactNode; account: ReactNode };

/**
 * The dashboard's sidebar. On wide screens it is a column of pills. On tablets
 * and phones it is a bar with the current page and a menu button that opens
 * every page as a grid, so nothing scrolls sideways. Reviewers only see the
 * pages they can use.
 */
export function AdminSidebar({ role, canEditContent, counts: firstCounts, brand, account }: Props) {
  const pathname = usePathname();
  // The first counts stream in with the page. The layout stays put between pages, so they refresh
  // after each later one; opening an application lowers it.
  const [counts, setCounts] = useState<Counts>({ applications: 0, hackathon: 0 });
  // The first page's counts come from the layout, so only later pages ask again.
  const firstPage = useRef(true);
  // Once a later page has asked for fresh counts, a slow first answer must not overwrite them.
  const refreshed = useRef(false);
  useEffect(() => {
    let current = true;
    // A promise passed from the server arrives as a bare thenable: wrap it to get a real promise.
    Promise.resolve(firstCounts).then((first) => { if (current && !refreshed.current) setCounts(first); }).catch(() => {});
    return () => { current = false; };
  }, [firstCounts]);
  useEffect(() => {
    if (firstPage.current) { firstPage.current = false; return; }
    refreshed.current = true;
    let current = true;
    navCounts().then((next) => { if (current) setCounts(next); }).catch(() => {});
    return () => { current = false; };
  }, [pathname]);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  // Close the menu once a link has taken the reviewer somewhere else.
  if (open && openedAt !== pathname) setOpen(false);

  const visible = items.filter((item) => role === 'admin' || item.reviewers || (item.editors && canEditContent));
  const isCurrent = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href));
  const current = visible.find((item) => isCurrent(item.href)) ?? (pathname.startsWith('/admin/account') ? { label: 'Password', icon: KeyRound } : null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = () => { setOpenedAt(pathname); setOpen((value) => !value); };

  return (
    <aside className="admin-sidebar" data-open={open}>
      <div className="admin-sidebar-bar">
        {brand}
        <button className="admin-menu-toggle" type="button" aria-expanded={open} aria-controls="admin-menu" onClick={toggle}>
          {current && <span className="admin-menu-current">{current.label}</span>}
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </div>
      <div className="admin-menu" id="admin-menu">
        <nav className="admin-nav" aria-label="Admin">
          {visible.map(({ href, label, icon: Icon, count }) => {
            const number = count ? counts[count] : 0;
            return (
              <Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>
                <Icon size={17} aria-hidden="true" />{label}
                {number > 0 && <span className="admin-nav-count" title={count === 'hackathon' ? `${number} queries waiting for a reply` : `${number} not opened yet`}>{number}<span className="sr-only">{count === 'hackathon' ? ' queries waiting for a reply' : ' not opened yet'}</span></span>}
              </Link>
            );
          })}
        </nav>
        {account}
      </div>
    </aside>
  );
}
