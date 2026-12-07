'use server';

import { failed, readValues, type FormState } from '@/lib/admin/form-state';
import { isRegistrationOpen, memberField } from '@/lib/hackathon/options';
import { loadHackathonSettings } from '@/lib/hackathon/server';
import { parseRegistration, registrationFields } from '@/lib/hackathon/validation';
import { createServiceClient } from '@/lib/supabase/server';

const CLOSED = 'Registration is not open right now. Follow TES on Instagram to hear when it opens.';
const UNIQUE_VIOLATION = '23505';

export async function registerTeam(_previous: FormState, formData: FormData): Promise<FormState> {
  // A field people never see. Bots that fill it get a normal-looking answer and nothing is saved.
  if (formData.get('website')) return { status: 'saved' };

  let settings;
  try {
    settings = await loadHackathonSettings();
  } catch (error) {
    console.error('Hackathon form could not load its settings:', error);
    return failed('Something went wrong on our side. Try again in a few minutes.');
  }
  const client = createServiceClient();
  if (!settings || !client || !isRegistrationOpen(settings)) return failed(CLOSED);

  const values = readValues(formData, registrationFields(settings.max_team_size));
  const parsed = parseRegistration(values, { minTeamSize: settings.min_team_size, maxTeamSize: settings.max_team_size });
  if ('fieldErrors' in parsed) return { status: 'error', message: 'Check the highlighted fields.', fieldErrors: parsed.fieldErrors, values };
  const { data } = parsed;

  // Say exactly who is already registered, rather than a generic duplicate error.
  const rolls = data.members.map((member) => member.rollNumber);
  const emails = data.members.map((member) => member.email);
  const [takenMembers, takenTeam] = await Promise.all([
    client.from('hackathon_members').select('roll_number, email').or(`roll_number.in.(${rolls.map((roll) => `"${roll}"`).join(',')}),email.in.(${emails.map((email) => `"${email}"`).join(',')})`),
    client.from('hackathon_teams').select('id').ilike('name', data.teamName.replace(/[\\%_]/g, '\\$&')).limit(1),
  ]);
  if (takenMembers.error || takenTeam.error) {
    console.error('Hackathon duplicate check failed:', (takenMembers.error ?? takenTeam.error)?.message);
    return failed('Your registration could not be saved. Try again in a few minutes.', values);
  }
  const fieldErrors: Record<string, string[]> = {};
  if (takenTeam.data.length > 0) fieldErrors.teamName = ['Another team already has this name.'];
  data.members.forEach((member, index) => {
    if (takenMembers.data.some((row) => row.roll_number === member.rollNumber)) fieldErrors[memberField(index, 'rollNumber')] = ['This roll number is already registered with a team.'];
    if (takenMembers.data.some((row) => row.email === member.email)) fieldErrors[memberField(index, 'email')] = ['This email is already registered with a team.'];
  });
  if (Object.keys(fieldErrors).length > 0) return { status: 'error', message: 'Some of these details are already registered.', fieldErrors, values };

  const { error } = await client.rpc('register_hackathon_team', {
    team: { name: data.teamName, problem: data.problem, idea: data.idea },
    members: data.members.map((member, position) => ({
      position,
      name: member.name,
      roll_number: member.rollNumber,
      email: member.email,
      year_of_study: member.yearOfStudy,
      phone: position === 0 ? data.leaderPhone : null,
      github: member.github,
    })),
  });
  if (error) {
    // Someone registered the same details a moment ago.
    if (error.code === UNIQUE_VIOLATION) return failed('Someone in this team, or the team name, was registered just now. Check the details and try again.', values);
    console.error('Hackathon registration failed:', error.code, error.message);
    return failed('Your registration could not be saved. Try again in a few minutes.', values);
  }
  return { status: 'saved', message: data.teamName };
}
