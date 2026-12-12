import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HackathonTabs } from '@/components/admin/hackathon-tabs';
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
      />
      <HackathonTabs current="settings" />
      <HackathonSettingsForm settings={settings} />
    </>
  );
}
