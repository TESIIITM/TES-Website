import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import type { HackathonSettings } from './options';

/**
 * The hackathon's settings for the public page. Read with the server's key,
 * since visitors have no access to the table; nothing private is in it.
 */
export async function loadHackathonSettings(): Promise<HackathonSettings | null> {
  const client = createServiceClient();
  if (!client) return null;
  const { data, error } = await client.from('hackathon_settings').select('*').maybeSingle();
  if (error) throw new Error(`Could not load hackathon settings: ${error.message}`);
  return data;
}
