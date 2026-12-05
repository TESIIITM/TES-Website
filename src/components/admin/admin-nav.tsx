'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Compass, FolderGit2, Images, Inbox, LayoutGrid, Link2, Megaphone, Newspaper, SquarePlay, Users, type LucideIcon } from 'lucide-react';

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/admin', label: 'Overview', icon: LayoutGrid },
  { href: '/admin/members', label: 'Members', icon: Users },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/admin/stories', label: 'Stories', icon: BookOpen },
  { href: '/admin/news', label: 'Tech news', icon: Newspaper },
  { href: '/admin/instagram', label: 'Instagram', icon: Images },
  { href: '/admin/videos', label: 'Videos', icon: SquarePlay },
  { href: '/admin/domains', label: 'Domains', icon: Compass },
  { href: '/admin/github', label: 'GitHub', icon: FolderGit2 },
  { href: '/admin/settings', label: 'Links', icon: Link2 },
  { href: '/admin/applications', label: 'Applications', icon: Inbox },
];

export function AdminNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const isCurrent = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href));

  // On small screens the nav is one scrolling row; keep the current page in view.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    const offset = current.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    nav.scrollLeft += offset - (nav.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav className="admin-nav" aria-label="Admin" ref={navRef}>
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>
          <Icon size={17} aria-hidden="true" />{label}
        </Link>
      ))}
    </nav>
  );
}
