'use client';

import { useActionState } from 'react';
import { Checkbox, FormMessage, TextArea, TextField } from '@/components/admin/fields';
import { SubmitButton } from '@/components/admin/submit-button';
import { initialFormState, type FormState } from '@/lib/admin/form-state';
import type { Tables } from '@/lib/supabase/database.types';

type Props = {
  event?: Tables<'events'>;
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
};

export function EventForm({ event: item, action }: Props) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form className="admin-form" action={formAction} noValidate>
      <FormMessage state={state} />

      <fieldset className="admin-fieldset">
        <legend>Event</legend>
        <TextField name="title" label="Title" required maxLength={120} placeholder="Git internals" className="admin-field-wide" state={state} defaultValue={item?.title} />
        <TextArea name="summary" label="Summary" required maxLength={600} rows={3} hint="What happened, or what to expect." className="admin-field-wide" state={state} defaultValue={item?.summary} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>When and where</legend>
        <TextField name="startsOn" label="Date" type="date" required hint="Listed as coming up until its last day is over." state={state} defaultValue={item?.starts_on} />
        <TextField name="endsOn" label="Last day" type="date" hint="Optional. Only for events over several days." state={state} defaultValue={item?.ends_on} />
        <TextField name="time" label="Time" maxLength={40} placeholder="5:30 pm" hint="Optional." state={state} defaultValue={item?.time_label} />
        <TextField name="venue" label="Venue" maxLength={120} placeholder="LT 1, or Online" hint="Optional." state={state} defaultValue={item?.venue} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>Link</legend>
        <TextField name="linkLabel" label="Link text" maxLength={60} placeholder="See the post" state={state} defaultValue={item?.link_label} />
        <TextField name="linkUrl" label="Link" type="url" placeholder="https://" hint="Optional. A sign-up form, post or recording." state={state} defaultValue={item?.link_url} />
      </fieldset>

      <Checkbox name="isPublished" label="Show on the site" hint="Uncheck to keep it as a draft." state={state} defaultChecked={item?.is_published ?? true} />
      <div className="admin-form-actions"><SubmitButton>{item ? 'Save changes' : 'Add event'}</SubmitButton></div>
    </form>
  );
}
