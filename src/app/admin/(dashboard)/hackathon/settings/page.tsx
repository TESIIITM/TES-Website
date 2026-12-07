import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth';
import { HackathonSettingsForm } from './settings-form';

export const metadata: Metadata = { title: 'Hackathon settings' };

export default async function HackathonSettingsPage() {
  const { supabase } = await requireAdmin();
  const { data: settings, error } = await supabase.from('hackathon_settings').select('*').maybeSingle();
  if (error) throw error;
  if (!settings) notFound();

  return (
    <>
      <PageHeader
        title="Hackathon settings"
        description="What /hackathon says, when registration is open, and how big teams can be."
        back={{ href: '/admin/hackathon', label: 'Hackathon' }}
      />
      <HackathonSettingsForm settings={settings} />
    </>
  );
}
