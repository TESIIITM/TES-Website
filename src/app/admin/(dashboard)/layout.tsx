import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AdminSidebar } from '@/components/admin/admin-nav';
import { HOME, requireStaff } from '@/lib/auth';
import { describeTeams } from '@/lib/reviewers';
import { yearLabel } from '@/lib/recruitment/options';
import { signOut } from '../actions';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, role, reviewer } = await requireStaff();
  return (
    <div className="admin-shell">
      <AdminSidebar
        role={role}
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
