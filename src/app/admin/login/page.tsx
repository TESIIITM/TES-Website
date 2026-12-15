import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession, HOME } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { SetupNotice } from '@/components/admin/setup-notice';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in' };

type Props = { searchParams: Promise<{ denied?: string; link?: string; expired?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const configured = isSupabaseConfigured();
  const session = configured ? await getSession() : null;
  const { denied, link, expired } = await searchParams;
  // After a session was ended elsewhere, its cookie can outlive it until the token expires; stay
  // here so the person can sign in again instead of being sent back to the page that refused them.
  if (session?.role && !expired) redirect(HOME[session.role]);

  return (
    <main className="admin-login">
      <div className="admin-login-panel">
        <div className="admin-brand">
          <Image className="brand-compass" src="/assets/compass.svg" width={37} height={37} alt="" />
          <Image className="brand-wordmark" src="/assets/enigma-wordmark.png" width={117} height={49} alt="The Enigma Society" />
        </div>
        <h1>Sign in.</h1>
        {configured ? (
          <>
            <p>For society maintainers and team reviewers. Accounts are added by an admin.</p>
            {(denied || (session && !session.role)) && (
              <p className="admin-message admin-message-error" role="alert">That account does not have access to the dashboard. Ask an admin to add you.</p>
            )}
            {expired && (
              <p className="admin-message admin-message-error" role="alert">You were signed out. Sign in again to continue.</p>
            )}
            {link === 'invalid' && (
              <p className="admin-message admin-message-error" role="alert">That link has expired or was already used. Ask an admin to send you a new one.</p>
            )}
            <LoginForm />
          </>
        ) : (
          <SetupNotice />
        )}
        <Link className="admin-link" href="/">← Back to the site</Link>
      </div>
    </main>
  );
}
