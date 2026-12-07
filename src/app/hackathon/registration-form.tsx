'use client';

import { useActionState, useState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { ArrowRight, Check, Plus, X } from 'lucide-react';
import { initialFormState, type FormState } from '@/lib/admin/form-state';
import { IDEA_MAX, IIITM_EMAIL_DOMAIN, PROBLEM_MAX, memberField } from '@/lib/hackathon/options';
import { YEARS } from '@/lib/recruitment/options';
import { registerTeam } from './actions';

type Props = { minTeamSize: number; maxTeamSize: number };

type FieldProps = {
  name: string;
  label: string;
  state: FormState;
  hint?: ReactNode;
  optional?: boolean;
  wide?: boolean;
  children: (a11y: { id: string; name: string; 'aria-invalid'?: true; 'aria-describedby'?: string; defaultValue: string }) => ReactNode;
};

function Field({ name, label, state, hint, optional, wide, children }: FieldProps) {
  const error = state.fieldErrors?.[name]?.[0];
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`hack-field${wide ? ' hack-field-wide' : ''}`} data-invalid={error ? '' : undefined}>
      <label htmlFor={name}>{label}{optional && <span className="hack-optional"> (optional)</span>}</label>
      {children({ id: name, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, defaultValue: state.values?.[name] ?? '' })}
      {hint && <p className="hack-hint" id={`${name}-hint`}>{hint}</p>}
      {error && <p className="hack-error" id={`${name}-error`}>{error}</p>}
    </div>
  );
}

function MemberFields({ index, state, onRemove }: { index: number; state: FormState; onRemove?: () => void }) {
  const isLeader = index === 0;
  return (
    <fieldset className="hack-member">
      <legend>
        <span className="hack-member-mark" aria-hidden="true">{index + 1}</span>
        {isLeader ? 'Team leader' : `Member ${index + 1}`}
      </legend>
      {onRemove && (
        <button className="hack-remove" type="button" onClick={onRemove} aria-label={`Remove member ${index + 1}`}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
      <Field name={memberField(index, 'name')} label="Full name" state={state}>
        {(props) => <input {...props} type="text" autoComplete={isLeader ? 'name' : 'off'} maxLength={120} required />}
      </Field>
      <Field name={memberField(index, 'rollNumber')} label="Roll number" state={state}>
        {(props) => <input {...props} type="text" placeholder="2024IMT-045" autoCapitalize="characters" maxLength={30} required />}
      </Field>
      <Field name={memberField(index, 'email')} label="College email" state={state}>
        {(props) => <input {...props} type="email" placeholder={`you@${IIITM_EMAIL_DOMAIN}`} autoComplete={isLeader ? 'email' : 'off'} maxLength={254} required />}
      </Field>
      <Field name={memberField(index, 'yearOfStudy')} label="Year" state={state}>
        {(props) => (
          <select {...props} key={props.defaultValue} required>
            <option value="" disabled>Choose a year</option>
            {YEARS.map((year) => <option key={year.value} value={year.value}>{year.label}</option>)}
          </select>
        )}
      </Field>
      {isLeader && (
        <Field name="leaderPhone" label="Phone" state={state} hint="Only the organisers see it, to reach the team.">
          {(props) => <input {...props} type="tel" inputMode="tel" placeholder="98765 43210" autoComplete="tel" maxLength={20} required />}
        </Field>
      )}
      <Field name={memberField(index, 'github')} label="GitHub username" state={state} optional>
        {(props) => <input {...props} type="text" placeholder="octocat" autoCapitalize="off" spellCheck={false} maxLength={80} />}
      </Field>
    </fieldset>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="hack-submit" type="submit" disabled={pending}>
      {pending ? 'Registering…' : <>Register the team <ArrowRight size={17} aria-hidden="true" /></>}
    </button>
  );
}

export function RegistrationForm({ minTeamSize, maxTeamSize }: Props) {
  const [state, formAction] = useActionState(registerTeam, initialFormState);
  const sent = Number(state.values?.memberCount);
  const [count, setCount] = useState(Number.isInteger(sent) && sent >= minTeamSize && sent <= maxTeamSize ? sent : minTeamSize);

  if (state.status === 'saved') {
    return (
      <div className="hack-done" role="status">
        <span className="hack-done-mark" aria-hidden="true"><Check size={22} /></span>
        <h2>{state.message ? <>{state.message} is registered.</> : 'Your team is registered.'}</h2>
        <p>Thank you. The organisers will contact your team leader with the next steps before the hackathon begins. Follow TES on Instagram for updates.</p>
      </div>
    );
  }

  return (
    // Remounted after each attempt, so the fields show what was sent.
    <form key={JSON.stringify(state.values ?? null)} className="hack-form" action={formAction} noValidate>
      {state.status === 'error' && state.message && <p className="hack-message" role="alert">{state.message}</p>}

      {/* Hidden from people; bots that fill it are ignored. */}
      <div className="hack-trap" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="memberCount" value={count} />

      <fieldset className="hack-group">
        <legend>Your team</legend>
        <Field name="teamName" label="Team name" state={state} wide>
          {(props) => <input {...props} type="text" maxLength={60} required />}
        </Field>
        <Field name="problem" label="The campus problem" state={state} wide hint="What is not working on campus today, and who it affects.">
          {(props) => <textarea {...props} rows={4} maxLength={PROBLEM_MAX} required />}
        </Field>
        <Field name="idea" label="Your idea" state={state} wide hint="How you plan to solve it, and what you might build. It can change during the hackathon.">
          {(props) => <textarea {...props} rows={4} maxLength={IDEA_MAX} required />}
        </Field>
      </fieldset>

      <div className="hack-group">
        <div className="hack-group-head">
          <h3>Members</h3>
          <p>{minTeamSize === maxTeamSize ? `${minTeamSize} per team` : `${minTeamSize} to ${maxTeamSize} per team`}, all IIITM students with their @{IIITM_EMAIL_DOMAIN} email. The leader registers everyone.</p>
        </div>
        {state.fieldErrors?.memberCount && <p className="hack-error" role="alert">{state.fieldErrors.memberCount[0]}</p>}
        {Array.from({ length: count }, (_, index) => (
          <MemberFields key={index} index={index} state={state} onRemove={index === count - 1 && count > minTeamSize ? () => setCount(count - 1) : undefined} />
        ))}
        {count < maxTeamSize && (
          <button className="hack-add" type="button" onClick={() => setCount(count + 1)}>
            <Plus size={16} aria-hidden="true" /> Add a member
          </button>
        )}
      </div>

      <div className="hack-consent" data-invalid={state.fieldErrors?.consent ? '' : undefined}>
        <input id="consent" name="consent" type="checkbox" defaultChecked={state.values?.consent === 'on'} aria-describedby={state.fieldErrors?.consent ? 'consent-error' : undefined} />
        <label htmlFor="consent">Everyone in this team has agreed to take part, and to TES keeping these details to run the hackathon.</label>
        {state.fieldErrors?.consent && <p className="hack-error" id="consent-error">{state.fieldErrors.consent[0]}</p>}
      </div>

      <Submit />
    </form>
  );
}
