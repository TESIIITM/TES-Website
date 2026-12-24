'use client';

import { useActionState, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useFormStatus } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';
import { ExternalLink } from '@/components/site/external-link';
import { initialFormState, type FieldErrors, type FormState } from '@/lib/admin/form-state';
import { COMMUNITY_ERROR, IDEA_MAX, IIITM_EMAIL_DOMAIN, PROBLEM_MAX, PROBLEM_TITLE_MAX, memberField } from '@/lib/hackathon/options';
import { YEARS, yearLabel } from '@/lib/recruitment/options';
import { clearDraft, readDraft, saveDraft, type Draft } from '../join/draft';
import { Signature } from '../join/form-art';
import { PeopleGlyph } from './art';
import { CountedText, Field } from './field';
import { useFullLink } from './full-link';
import { SlidesUpload } from './slides-upload';
import { TeamPass, type PassMember } from './team-pass';

type Props = {
  title: string;
  minTeamSize: number;
  maxTeamSize: number;
  finale: string | null;
  /** The TES community invite. When set, the team (or solo entrant) confirms it has joined before registering. */
  communityUrl?: string | null;
  /** The server action that saves the form: a new registration, or an edit bound to the team's link. */
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** An edit starts from the team as saved, and keeps no draft. */
  edit?: { values: Record<string, string>; closesAt: string | null };
};

const DRAFT_KEY = 'tes-hackathon-draft';
const STEPS = ['Team', 'Members', 'Review'] as const;
const SOLO_STEPS = ['Entry', 'You', 'Review'] as const;
const TEAM_FIELDS = ['memberCount', 'teamName', 'problemTitle', 'problem', 'idea', 'ideaSlides', 'ideaSlidesPath', 'ideaSlidesName'];

type Snapshot = { teamName: string; problemTitle: string; problem: string; idea: string; slides: string; phone: string; mentor: boolean; members: (PassMember & { email: string; github: string })[] };

/** What the form holds now, or what the server sent back before the form exists. */
function read(form: HTMLFormElement | null, count: number, state: FormState): Snapshot {
  const data = form ? new FormData(form) : null;
  const get = (name: string) => String(data ? (data.get(name) ?? '') : (state.values?.[name] ?? '')).trim();
  return {
    teamName: get('teamName'),
    problemTitle: get('problemTitle'),
    problem: get('problem'),
    idea: get('idea'),
    slides: get('ideaSlidesName'),
    phone: get('leaderPhone'),
    mentor: get('mentor') === 'on',
    members: Array.from({ length: count }, (_, index) => ({
      name: get(memberField(index, 'name')),
      year: get(memberField(index, 'yearOfStudy')),
      roll: get(memberField(index, 'rollNumber')),
      email: get(memberField(index, 'email')),
      github: get(memberField(index, 'github')),
    })),
  };
}

/** Quick checks before moving on a step. The server checks everything again. */
type Checks = { consent: boolean; showcase: boolean; savedSlides: boolean; community: boolean | null };

function stepErrors(step: number, snapshot: Snapshot, checks: Checks): FieldErrors {
  const errors: FieldErrors = {};
  const add = (name: string, message: string) => { errors[name] = [message]; };
  if (step === 0) {
    if (snapshot.teamName.length < 2) add('teamName', snapshot.members.length === 1 ? 'Give your entry a name of at least 2 characters.' : 'Give your team a name of at least 2 characters.');
    if (snapshot.problemTitle.length < 3) add('problemTitle', 'Give the problem a short title.');
    if (!snapshot.problem) add('problem', 'Describe the problem on campus.');
    if (!snapshot.idea && !snapshot.slides && !checks.savedSlides) add('idea', 'Describe your idea in a few lines, or upload slides.');
  }
  if (step === 1) {
    snapshot.members.forEach((member, index) => {
      if (!member.name) add(memberField(index, 'name'), 'Required.');
      if (!/^[A-Za-z0-9/_-]{3,30}$/.test(member.roll)) add(memberField(index, 'rollNumber'), 'Use the roll number on the ID card, e.g. 2024IMT-045.');
      if (!member.email.toLowerCase().endsWith(`@${IIITM_EMAIL_DOMAIN}`)) add(memberField(index, 'email'), `Use the @${IIITM_EMAIL_DOMAIN} address.`);
      if (!member.year) add(memberField(index, 'yearOfStudy'), 'Choose a year.');
      if (!member.github.replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/^@/, '').replace(/\/+$/, '')) add(memberField(index, 'github'), 'Enter your GitHub username, e.g. octocat.');
    });
    if (snapshot.phone.replace(/\D/g, '').length < 10) add('leaderPhone', 'Enter a phone number with 10 digits.');
  }
  if (step === 2 && !checks.consent) add('consent', 'Please confirm to register.');
  if (step === 2 && !checks.showcase) add('showcase', 'Please agree to register.');
  if (step === 2 && checks.community === false) add('community', COMMUNITY_ERROR);
  return errors;
}

/** The step a server error belongs to, so the form opens where the problem is. */
function stepOf(errors: FieldErrors | undefined): number {
  const keys = Object.keys(errors ?? {});
  if (keys.some((key) => TEAM_FIELDS.includes(key))) return 0;
  if (keys.some((key) => key.startsWith('member') || key === 'leaderPhone' || key === 'mentor')) return 1;
  return keys.length ? 2 : 0;
}

function Submit({ edit, solo }: { edit: boolean; solo: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className="hk-button hk-button-go" type="submit" disabled={pending} aria-disabled={pending}>
      {pending ? (edit ? 'Saving…' : 'Registering…') : <>{edit ? 'Save the changes' : solo ? 'Register' : 'Register the team'} <Check size={17} aria-hidden="true" /></>}
    </button>
  );
}

/** The leader's edit link, shown once after registering, in case the email does not arrive. */
function EditLink({ path }: { path: string }) {
  const url = useFullLink(path);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // The link is on screen to copy by hand.
    }
  };
  return (
    <div className="hack-link-box">
      <a href={path} className="hack-link-url">{url}</a>
      <button className="hack-copy" type="button" onClick={copy}>
        {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  );
}

function MemberFields({ index, state, solo }: { index: number; state: FormState; solo: boolean }) {
  const isLeader = index === 0;
  return (
    <fieldset className="hk-member">
      <legend>
        {!solo && <span className="hk-member-no" aria-hidden="true">{index + 1}</span>}
        {solo ? 'Your details' : isLeader ? 'Team leader' : `Member ${index + 1}`}
        {isLeader && !solo && <span className="hk-member-note">registers the team</span>}
      </legend>
      <div className="join-grid">
        <Field name={memberField(index, 'name')} label="Full name" state={state}>
          {(props) => <input {...props} type="text" autoComplete={isLeader ? 'name' : 'off'} maxLength={120} required />}
        </Field>
        <Field name={memberField(index, 'rollNumber')} label="Roll number" state={state}>
          {(props) => <input {...props} type="text" placeholder="2024IMT-045" autoCapitalize="characters" maxLength={30} required />}
        </Field>
        <Field name={memberField(index, 'email')} label="College email" state={state}>
          {(props) => <input {...props} type="email" placeholder={`you@${IIITM_EMAIL_DOMAIN}`} autoComplete={isLeader ? 'email' : 'off'} maxLength={254} required />}
        </Field>
        <Field name={memberField(index, 'yearOfStudy')} label="Year of study" state={state}>
          {(props) => (
            <select key={props.defaultValue} {...props} required>
              <option value="" disabled>Choose a year</option>
              {YEARS.map((year) => <option key={year.value} value={year.value}>{year.label}</option>)}
            </select>
          )}
        </Field>
        {isLeader && (
          <Field name="leaderPhone" label="Phone" state={state} hint={solo ? 'Only the organisers see it, to reach you.' : 'Only the organisers see it, to reach the team.'}>
            {(props) => <input {...props} type="tel" inputMode="tel" placeholder="98765 43210" autoComplete="tel" maxLength={20} required />}
          </Field>
        )}
        <Field name={memberField(index, 'github')} label="GitHub username" state={state}>
          {(props) => <input {...props} type="text" placeholder="octocat" autoCapitalize="off" spellCheck={false} maxLength={80} required />}
        </Field>
      </div>
    </fieldset>
  );
}

export function RegistrationForm({ title, minTeamSize, maxTeamSize, finale, communityUrl, action, edit }: Props) {
  const [result, formAction] = useActionState(action, initialFormState);
  // Undefined until read after hydration, so the server and first client render match.
  const [draft, setDraft] = useState<Draft | null>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists in the browser.
  useEffect(() => setDraft(edit ? null : readDraft(DRAFT_KEY)), [edit]);
  // A returned form has the latest answers; before that, an edit starts from the saved team, and a new one from a draft.
  const start = edit?.values ?? draft;
  const state = useMemo(() => (!result.values && start ? { ...result, values: start } : result), [result, start]);
  useEffect(() => { if (result.status === 'saved' && !edit) clearDraft(DRAFT_KEY); }, [result.status, edit]);

  const sizes = Array.from({ length: maxTeamSize - minTeamSize + 1 }, (_, index) => minTeamSize + index);
  const sent = Number(state.values?.memberCount);
  const fromState = Number.isInteger(sent) && sizes.includes(sent) ? sent : minTeamSize;
  const [count, setCount] = useState(fromState);
  // One person on their own: the form speaks to them rather than to a team.
  const solo = count === 1;
  const steps = solo ? SOLO_STEPS : STEPS;
  const [step, setStep] = useState(0);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [snapshot, setSnapshot] = useState(() => read(null, fromState, state));
  // A returned form: show what was sent, and open the step with the first problem.
  const [shownState, setShownState] = useState(state);
  if (shownState !== state) {
    setShownState(state);
    setClientErrors({});
    // A saved team keeps its pass as it was sent; the server sends no values back.
    if (state.status !== 'saved') {
      setCount(fromState);
      setSnapshot(read(null, fromState, state));
    }
    if (state.status === 'error') setStep(stepOf(state.fieldErrors));
    // A saved edit shows the team as it now stands.
    if (state.status === 'saved' && edit) setStep(2);
  }

  const formRef = useRef<HTMLFormElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const savedSlides = edit?.values.savedSlides || null;
  const ticked = (id: string) => Boolean(formRef.current?.querySelector<HTMLInputElement>(`#${id}`)?.checked);
  const checks = (): Checks => ({ consent: ticked('consent'), showcase: ticked('showcase'), savedSlides: Boolean(savedSlides), community: communityUrl ? ticked('community') : null });
  const refresh = () => {
    const current = read(formRef.current, count, state);
    setSnapshot(current);
    // A message goes as soon as its problem is fixed; new ones wait for Next or Register.
    setClientErrors((shownErrors) => {
      if (Object.keys(shownErrors).length === 0) return shownErrors;
      const still = stepErrors(step, current, checks());
      const kept = Object.fromEntries(Object.entries(shownErrors).filter(([key]) => key in still));
      return Object.keys(kept).length === Object.keys(shownErrors).length ? shownErrors : kept;
    });
    if (!edit && draft !== undefined && formRef.current) saveDraft(formRef.current, DRAFT_KEY);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh reads the form itself; these are what change it.
  useEffect(refresh, [count, draft]);

  const shown: FormState = { ...state, fieldErrors: { ...state.fieldErrors, ...clientErrors } };
  const go = (next: number) => {
    if (next > step) {
      const current = read(formRef.current, count, state);
      const errors = stepErrors(step, current, checks());
      setClientErrors(errors);
      if (Object.keys(errors).length) {
        formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(errors)[0]}"]`)?.focus();
        return;
      }
    } else {
      setClientErrors({});
    }
    setStep(next);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // The last check happens here too, so a missing tick shows at once instead of after a round trip.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const errors = stepErrors(2, read(formRef.current, count, state), checks());
    if (Object.keys(errors).length) {
      event.preventDefault();
      setClientErrors(errors);
    }
  };
  // Enter in a field moves on a step instead of sending the form early.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Enter' && step < 2 && (event.target as HTMLElement).tagName === 'INPUT') {
      event.preventDefault();
      go(step + 1);
    }
  };

  const pass = <TeamPass title={title} teamName={snapshot.teamName} problemTitle={snapshot.problemTitle} members={snapshot.members} finale={finale} registered={state.status === 'saved' && !edit} />;

  if (state.status === 'saved' && !edit) {
    return (
      <div className="hk-register-grid">
        <section className="hk-done" role="status">
          <span className="join-done-mark"><Check size={28} /></span>
          <h3>{state.message ? `${state.message} is registered.` : solo ? 'You are registered.' : 'Your team is registered.'}</h3>
          <p>{solo
            ? 'We have emailed you a confirmation. Until registration closes, you can change your entry from this private link, which is in the email too:'
            : 'We have emailed your team leader a confirmation, and told each member they are on the team. Until registration closes, the team can be changed from this private link, which is in the email too:'}</p>
          {state.secret && <EditLink path={state.secret} />}
          <p className="hk-done-note">Keep the link to yourself: anyone with it can change the registration. {solo ? 'If you are shortlisted, you hear by email and phone.' : 'Shortlisted teams hear by email and phone.'}</p>
          {communityUrl && <p className="hk-done-note">All further updates are shared in the TES community groups. Not in yet? <ExternalLink className="hk-inline-link" href={communityUrl}>Join the TES community</ExternalLink>.</p>}
        </section>
        <div className="hk-pass-wrap">{pass}</div>
      </div>
    );
  }

  return (
    <div className="hk-register-grid" ref={topRef}>
      <div className="hk-wizard">
        <ol className="hk-steps" aria-label="Registration steps">
          {steps.map((label, index) => (
            <li key={label} data-state={index < step ? 'done' : index === step ? 'now' : 'next'} aria-current={index === step ? 'step' : undefined}>
              <button type="button" onClick={() => go(index)} disabled={index > step}>
                <span className="hk-step-mark" aria-hidden="true">{index < step ? <Check size={14} strokeWidth={2.4} /> : index + 1}</span>
                {label}
              </button>
            </li>
          ))}
        </ol>

        {/* Remounted after each attempt, so the fields show what was sent. */}
        <form key={JSON.stringify(state.values ?? null)} ref={formRef} className="hk-form" action={formAction} onInput={refresh} onChange={refresh} onKeyDown={onKeyDown} onSubmit={onSubmit} noValidate>
          {state.status === 'error' && state.message && <p className="join-message" role="alert">{state.message}</p>}
          {state.status === 'saved' && edit && <p className="hack-sent" role="status">{solo ? 'Changes saved. We have emailed you your entry as it now stands.' : 'Changes saved. We have emailed the team leader the team as it now stands.'}</p>}
          <div className="join-trap" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          <fieldset className="hk-step" hidden={step !== 0}>
            <legend className="hk-step-title">{solo ? 'You and the problem you will solve' : 'Your team and the problem you will solve'}</legend>
            <div className="join-question join-question-wide" data-invalid={shown.fieldErrors?.memberCount ? '' : undefined}>
              <div className="join-question-head" id="memberCount-label"><span className="join-label">{!sizes.includes(1) ? 'How many people are in your team?' : sizes.length > 1 ? 'Taking part on your own, or as a team?' : 'Entries are solo'}</span></div>
              <p className="join-hint" id="memberCount-hint">All IIITM students with their @{IIITM_EMAIL_DOMAIN} email. {!sizes.includes(1) ? 'Each student can be on one team only.' : sizes.length > 1 ? 'Each student can take part once, on their own or in one team.' : 'Each student takes part once, on their own.'}</p>
              <div className="join-choices hk-sizes" role="radiogroup" aria-labelledby="memberCount-label" aria-describedby="memberCount-hint">
                {sizes.map((size) => (
                  <label key={size} className="join-choice">
                    <input type="radio" name="memberCount" value={size} checked={count === size} onChange={() => setCount(size)} />
                    <span><b>{size === 1 ? 'Just me' : `${size} people`}</b><PeopleGlyph count={size} /></span>
                  </label>
                ))}
              </div>
              {shown.fieldErrors?.memberCount && <p className="join-error">{shown.fieldErrors.memberCount[0]}</p>}
            </div>
            <Field name="teamName" label={solo ? 'Entry name' : 'Team name'} state={shown} wide hint={solo ? 'A name for your entry, shown on your pass. Your own name works too.' : undefined}>
              {(props) => <input {...props} type="text" maxLength={60} required />}
            </Field>
            <Field name="problemTitle" label="Problem statement title" state={shown} wide hint="A short name for the problem, shown on your pass and to the organisers, e.g. Mess menu only on paper.">
              {(props) => <input {...props} type="text" maxLength={PROBLEM_TITLE_MAX} required />}
            </Field>
            <Field name="problem" label="The campus problem" state={shown} wide hint="What is not working on campus today, who it affects, and how often.">
              {(props) => <CountedText {...props} rows={4} max={PROBLEM_MAX} />}
            </Field>
            <Field name="idea" label="Your idea" state={shown} wide hint="How you plan to solve the problem and what you might build. The organisers read it to draw up the shortlist, and it can change while you build. With slides below, a line or two is enough.">
              {(props) => <CountedText {...props} rows={4} max={IDEA_MAX} required={false} />}
            </Field>
            <Field name="ideaSlides" label="Slides" state={shown} wide optional hint="A short deck on the idea, if you have one: PDF or PowerPoint, up to 10 MB.">
              {(props) => <SlidesUpload defaultPath={state.values?.ideaSlidesPath ?? ''} defaultName={state.values?.ideaSlidesName ?? ''} saved={savedSlides} describedBy={props['aria-describedby']} onChange={refresh} />}
            </Field>
            <div className="hk-step-nav"><span /><button className="hk-button" type="button" onClick={() => go(1)}>{solo ? 'Next: your details' : 'Next: members'} <ArrowRight size={17} aria-hidden="true" /></button></div>
          </fieldset>

          <fieldset className="hk-step" hidden={step !== 1}>
            <legend className="hk-step-title">{solo ? 'About you' : 'Who is in the team'}</legend>
            {Array.from({ length: count }, (_, index) => <MemberFields key={index} index={index} state={shown} solo={solo} />)}
            <div className="join-consent">
              <input id="mentor" name="mentor" type="checkbox" defaultChecked={state.values?.mentor === 'on'} aria-describedby="mentor-hint" />
              <label htmlFor="mentor">{solo ? 'I would like a mentor' : 'We would like a mentor'}</label>
              <p className="join-hint" id="mentor-hint">Optional. A TES mentor can help with the idea and the build along the way.</p>
            </div>
            <div className="hk-step-nav">
              <button className="hk-button hk-button-quiet" type="button" onClick={() => go(0)}><ArrowLeft size={17} aria-hidden="true" /> Back</button>
              <button className="hk-button" type="button" onClick={() => go(2)}>Next: review <ArrowRight size={17} aria-hidden="true" /></button>
            </div>
          </fieldset>

          <fieldset className="hk-step" hidden={step !== 2}>
            <legend className="hk-step-title">Check it, sign it, send it</legend>
            <dl className="hk-review">
              <div><dt>{solo ? 'Entry' : 'Team'}</dt><dd>{snapshot.teamName || '—'}</dd><button type="button" onClick={() => go(0)}>Edit</button></div>
              <div><dt>Problem</dt><dd><b>{snapshot.problemTitle || '—'}</b>{snapshot.problem && <><br />{snapshot.problem}</>}</dd></div>
              <div><dt>Slides</dt><dd>{snapshot.slides || savedSlides || '—'}</dd></div>
              {snapshot.idea && <div><dt>Notes</dt><dd>{snapshot.idea}</dd></div>}
              <div>
                <dt>{solo ? 'You' : 'Members'}</dt>
                <dd>
                  <ul>
                    {snapshot.members.map((member, index) => (
                      <li key={index}><b>{member.name || '—'}</b> {[member.year && yearLabel(member.year), member.roll.toUpperCase(), member.email].filter(Boolean).join(' · ')}{index === 0 && snapshot.phone ? ` · ${snapshot.phone}` : ''}</li>
                    ))}
                  </ul>
                </dd>
                <button type="button" onClick={() => go(1)}>Edit</button>
              </div>
              <div><dt>Mentor</dt><dd>{snapshot.mentor ? 'Yes, please' : 'No'}</dd></div>
            </dl>
            {edit && <p className="hk-edit-note">{`You can keep changing ${solo ? 'your entry' : 'the team'} until registration closes${edit.closesAt ? ` on ${edit.closesAt}` : ''}.`}{solo ? '' : ' New members are told they are on the team.'}</p>}
            <div className="join-consent" data-invalid={shown.fieldErrors?.consent ? '' : undefined}>
              <input id="consent" name="consent" type="checkbox" defaultChecked={state.values?.consent === 'on'} aria-describedby={shown.fieldErrors?.consent ? 'consent-error' : 'consent-hint'} />
              <label htmlFor="consent">{solo ? 'I agree to take part and to follow the rules.' : 'Everyone in this team has agreed to take part and to follow the rules.'}</label>
              <p className="join-hint" id="consent-hint">TES keeps these details only to run the hackathon. Only the organisers see them.</p>
              {shown.fieldErrors?.consent && <p className="join-error" id="consent-error">{shown.fieldErrors.consent[0]}</p>}
            </div>
            <div className="join-consent" data-invalid={shown.fieldErrors?.showcase ? '' : undefined}>
              <input id="showcase" name="showcase" type="checkbox" defaultChecked={state.values?.showcase === 'on'} aria-describedby={shown.fieldErrors?.showcase ? 'showcase-error' : 'showcase-hint'} />
              <label htmlFor="showcase">{solo ? 'I agree that TES may showcase my project, including in the TES GitHub organisation, and that it may be used and built on further.' : 'We agree that TES may showcase our project, including in the TES GitHub organisation, and that it may be used and built on further.'}</label>
              <p className="join-hint" id="showcase-hint">{solo ? 'This covers the code, slides and demo you submit. Everyone agrees to it to take part.' : 'This covers the code, slides and demo the team submits. Every team agrees to it to take part.'}</p>
              {shown.fieldErrors?.showcase && <p className="join-error" id="showcase-error">{shown.fieldErrors.showcase[0]}</p>}
            </div>
            {communityUrl && (
              <div className="join-consent" data-invalid={shown.fieldErrors?.community ? '' : undefined}>
                <input id="community" name="community" type="checkbox" defaultChecked={state.values?.community === 'on'} aria-describedby={shown.fieldErrors?.community ? 'community-error' : 'community-hint'} />
                <label htmlFor="community">{solo ? 'I have joined the TES community.' : 'Everyone in this team has joined the TES community.'}</label>
                <p className="join-hint" id="community-hint">All further updates about the hackathon are shared in the TES community groups. {solo ? 'If you have not joined yet,' : 'If anyone has not joined yet,'} <ExternalLink className="hk-inline-link" href={communityUrl}>join the TES community</ExternalLink> first.</p>
                {shown.fieldErrors?.community && <p className="join-error" id="community-error">{shown.fieldErrors.community[0]}</p>}
              </div>
            )}
            <div className="hk-step-nav hk-send">
              <button className="hk-button hk-button-quiet" type="button" onClick={() => go(1)}><ArrowLeft size={17} aria-hidden="true" /> Back</button>
              <Signature />
              <Submit edit={Boolean(edit)} solo={solo} />
            </div>
          </fieldset>
        </form>
      </div>
      <div className="hk-pass-wrap">{pass}</div>
    </div>
  );
}
