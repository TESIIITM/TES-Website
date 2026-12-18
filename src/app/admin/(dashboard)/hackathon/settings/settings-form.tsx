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
      <Checkbox name="isPublic" label="Show the hackathon on the site" hint="Turn off to hide /hackathon, the teams' and students' private pages, and the home page button and popup. Nothing is deleted, and the dashboard keeps working." state={state} defaultChecked={settings.is_public} />
      <Checkbox name="isOpen" label="Accept registrations" hint="When off, /hackathon shows the details and says registration opens soon. When on, the form is open between the opening and closing times below." state={state} defaultChecked={settings.is_open} />

      <fieldset className="admin-fieldset">
        <legend>Home page button</legend>
        <Checkbox name="siteButtonVisible" label="Show a hackathon button on the home page" hint="It sits next to Start contributing and opens /hackathon. Turn it off to hide it." state={state} defaultChecked={settings.site_button_visible} />
        <TextField name="siteButtonLabel" label="Button text" maxLength={40} required state={state} defaultValue={settings.site_button_label} />
        <TextField name="siteButtonDetail" label="Second line" maxLength={60} required hint="Shown smaller, under the button text." state={state} defaultValue={settings.site_button_detail} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>Home page popup</legend>
        <Checkbox name="popupVisible" label="Show a popup on the home page" hint="Each visitor sees it once. Changing its words shows it again to everyone." state={state} defaultChecked={settings.popup_visible} />
        <TextField name="popupTitle" label="Title" maxLength={80} required className="admin-field-wide" state={state} defaultValue={settings.popup_title} />
        <TextArea name="popupBody" label="Message" rows={3} maxLength={400} required className="admin-field-wide" state={state} defaultValue={settings.popup_body} />
        <TextField name="popupButtonLabel" label="Button text" maxLength={40} required state={state} defaultValue={settings.popup_button_label} />
        <TextField name="popupButtonHref" label="Button link" maxLength={300} required hint="A page on the site, e.g. /hackathon, or a full https:// link." state={state} defaultValue={settings.popup_button_href} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>The page</legend>
        <TextField name="title" label="Name" maxLength={80} required state={state} defaultValue={settings.title} />
        <TextField name="tagline" label="Tagline" maxLength={160} required state={state} defaultValue={settings.tagline} />
        <TextArea name="about" label="Why we are running it" rows={6} maxLength={2000} required className="admin-field-wide" hint="Leave a blank line between paragraphs." state={state} defaultValue={settings.about} />
        <TextArea name="prizes" label="Prizes and perks" rows={4} maxLength={1000} required className="admin-field-wide" hint="One per line." state={state} defaultValue={settings.prizes} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>When and who</legend>
        <TextField name="schedule" label="Where and when" maxLength={200} required className="admin-field-wide" hint="Shown at the top, e.g. Online build in the winter vacation, finale on campus in January." state={state} defaultValue={settings.schedule} />
        <TextField name="minTeamSize" label="Smallest team" type="number" inputMode="numeric" min={1} max={6} required hint="1 lets students take part on their own. Raising it while registration is open makes solo entries add members before they can save a change." state={state} defaultValue={settings.min_team_size} />
        <TextField name="maxTeamSize" label="Largest team" type="number" inputMode="numeric" min={1} max={6} required state={state} defaultValue={settings.max_team_size} />
        <TextField name="communityUrl" label="TES community link" type="url" maxLength={300} className="admin-field-wide" hint="The invite link to the TES community, where further updates are shared. When set, registering asks each team to confirm it has joined, with this link beside the box. Leave empty to not ask." state={state} defaultValue={settings.community_url ?? ''} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>Timeline</legend>
        <p className="admin-muted admin-field-wide">Each date shows on /hackathon once it is set. Times are India time.</p>
        <TextField name="registrationOpensAt" label="Registration opens" type="datetime-local" hint="With registration turned on, the form opens by itself at this time. Until then the page counts down to it." state={state} defaultValue={indiaLocal(settings.registration_opens_at)} />
        <TextField name="registrationClosesAt" label="Registration closes" type="datetime-local" hint="The form closes by itself after this." state={state} defaultValue={indiaLocal(settings.registration_closes_at)} />
        <TextField name="shortlistOn" label="Shortlist announced" type="date" state={state} defaultValue={settings.shortlist_on} />
        <TextField name="startsOn" label="Build starts" type="date" state={state} defaultValue={settings.starts_on} />
        <TextField name="endsOn" label="Build ends" type="date" state={state} defaultValue={settings.ends_on} />
        <TextField name="submissionDueAt" label="Submissions due" type="datetime-local" state={state} defaultValue={indiaLocal(settings.submission_due_at)} />
        <TextField name="finaleOn" label="Finale" type="date" hint="On campus, judged by professors." state={state} defaultValue={settings.finale_on} />
        <TextField name="finaleVenue" label="Finale venue" maxLength={160} required className="admin-field-wide" state={state} defaultValue={settings.finale_venue} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>Rule book</legend>
        <TextArea name="rules" label="Rules" rows={10} maxLength={5000} required className="admin-field-wide" hint="One rule per line, shown as a numbered list." state={state} defaultValue={settings.rules} />
        <TextArea name="judging" label="How judging works" rows={6} maxLength={2000} required className="admin-field-wide" hint="One criterion per line: Name | weight | what the judges look for. The weights add up to 100." state={state} defaultValue={settings.judging} />
      </fieldset>

      <div className="admin-form-actions"><SubmitButton>Save settings</SubmitButton></div>
    </form>
  );
}
