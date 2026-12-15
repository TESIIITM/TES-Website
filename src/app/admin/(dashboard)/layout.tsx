import { Suspense, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AdminSidebar } from '@/components/admin/admin-nav';
import { NavigationProgress } from '@/components/admin/navigation-progress';
import { HOME, requireStaff } from '@/lib/auth';
import { describeTeams } from '@/lib/reviewers';
import { yearLabel } from '@/lib/recruitment/options';
import { navCounts, signOut } from '../actions';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, role, reviewer, canEditContent } = await requireStaff();
  // Not awaited: the sidebar and page show at once, and the counts fill in as soon as they arrive.
  const counts = navCounts();
  return (
    <div className="admin-shell">
      {/* useSearchParams needs a boundary; the line simply waits until the page is interactive. */}
      <Suspense fallback={null}><NavigationProgress /></Suspense>
      <AdminSidebar
        role={role}
        canEditContent={canEditContent}
        counts={counts}
        brand={(
          <Link className="admin-brand" href={HOME[role]} aria-label={role === 'admin' ? 'Dashboard overview' : 'Applications'}>
            <Image className="brand-compass" src="/assets/compass.svg" width={37} height={37} alt="" />
            <Image className="brand-wordmark" src="/assets/enigma-wordmark.png" width={117} height={49} alt="" />
          </Link>
        )}
        account={(
          <div className="admin-account">
            <span className="admin-account-label">Signed in as</span>
            <p>{user.email}</p>
            {reviewer && <span className="admin-account-role">{describeTeams(reviewer.teams)} reviewer · {yearLabel(reviewer.year_of_study)}</span>}
            <div>
              <Link className="admin-link" href="/" target="_blank">View site ↗</Link>
              <Link className="admin-link" href="/admin/account">Password</Link>
              <form action={signOut}><button className="admin-link" type="submit">Sign out</button></form>
            </div>
          </div>
        )}
      />
      <main className="admin-main" id="admin-main">{children}</main>
    </div>
  );
}
