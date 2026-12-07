'use client';

import { useActionState } from 'react';
import { Checkbox, FormMessage, TextArea, TextField } from '@/components/admin/fields';
import { SubmitButton } from '@/components/admin/submit-button';
import { initialFormState } from '@/lib/admin/form-state';
import type { HackathonSettings } from '@/lib/hackathon/options';
import { saveHackathonSettings } from '../actions';

/** A stored time as the `YYYY-MM-DDTHH:mm` a datetime-local input shows, in India time. */
function indiaLocal(iso: string | null): string {
  if (!iso) return '';
  const shifted = new Date(new Date(iso).getTime() + 330 * 60_000);
  return shifted.toISOString().slice(0, 16);
}

export function HackathonSettingsForm({ settings }: { settings: HackathonSettings }) {
  const [state, formAction] = useActionState(saveHackathonSettings, initialFormState);
  return (
    <form className="admin-form" action={formAction} noValidate>
      <FormMessage state={state} />
      <Checkbox name="isOpen" label="Accept registrations" hint="When off, /hackathon shows the details and says registration opens soon." state={state} defaultChecked={settings.is_open} />

      <fieldset className="admin-fieldset">
        <legend>The page</legend>
        <TextField name="title" label="Name" maxLength={80} required state={state} defaultValue={settings.title} />
        <TextField name="tagline" label="Tagline" maxLength={160} required state={state} defaultValue={settings.tagline} />
        <TextArea name="about" label="Why we are running it" rows={6} maxLength={2000} required className="admin-field-wide" hint="Leave a blank line between paragraphs." state={state} defaultValue={settings.about} />
        <TextArea name="prizes" label="Prizes and perks" rows={4} maxLength={1000} required className="admin-field-wide" hint="One per line." state={state} defaultValue={settings.prizes} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>When and who</legend>
        <TextField name="schedule" label="Where and when" maxLength={200} required className="admin-field-wide" hint="Shown at the top, e.g. Online, during the winter vacation." state={state} defaultValue={settings.schedule} />
        <TextField name="startsOn" label="Starts" type="date" hint="Optional until the dates are fixed." state={state} defaultValue={settings.starts_on} />
        <TextField name="endsOn" label="Ends" type="date" state={state} defaultValue={settings.ends_on} />
        <TextField name="minTeamSize" label="Smallest team" type="number" inputMode="numeric" min={1} max={6} required state={state} defaultValue={settings.min_team_size} />
        <TextField name="maxTeamSize" label="Largest team" type="number" inputMode="numeric" min={1} max={6} required state={state} defaultValue={settings.max_team_size} />
        <TextField name="registrationClosesAt" label="Registration closes" type="datetime-local" hint="India time. The form closes by itself after this. Optional." state={state} defaultValue={indiaLocal(settings.registration_closes_at)} />
      </fieldset>

      <div className="admin-form-actions"><SubmitButton>Save settings</SubmitButton></div>
    </form>
  );
}
