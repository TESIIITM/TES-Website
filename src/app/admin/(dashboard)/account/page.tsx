import type { Metadata } from 'next';
import { PageHeader } from '@/components/admin/page-header';
import { requireStaff } from '@/lib/auth';
import { ChangePasswordForm } from './change-password-form';

export const metadata: Metadata = { title: 'Password' };

export default async function AccountPage() {
  const { user } = await requireStaff();
  return (
    <>
      <PageHeader title="Password" description={`Change the password for ${user.email}.`} />
      <ChangePasswordForm email={user.email ?? ''} />
    </>
  );
}
