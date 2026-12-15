import 'server-only';
import type { StaffSession } from '@/lib/auth';

/** Categories already in use, offered as suggestions so filters stay consistent. */
export async function getStoryCategories(supabase: StaffSession['supabase']): Promise<string[]> {
  const { data } = await supabase.from('stories').select('category');
  return [...new Set((data ?? []).map((row) => row.category))].sort();
}
