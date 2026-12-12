'use client';

import { useState, type ReactNode, type TextareaHTMLAttributes } from 'react';
import type { FormState } from '@/lib/admin/form-state';

type FieldProps = {
  name: string;
  /** The input's id, when the name alone could clash with another form on the page. */
  id?: string;
  label: string;
  state: FormState;
  hint?: ReactNode;
  optional?: boolean;
  wide?: boolean;
  children: (a11y: { id: string; name: string; 'aria-invalid'?: true; 'aria-describedby'?: string; defaultValue: string }) => ReactNode;
};

/** A labelled input with its hint and error, in the /join form's style (join.css). */
export function Field({ name, id = name, label, state, hint, optional, wide, children }: FieldProps) {
  const error = state.fieldErrors?.[name]?.[0];
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`join-question${wide ? ' join-question-wide' : ''}`} data-invalid={error ? '' : undefined}>
      <div className="join-question-head">
        <label htmlFor={id}>{label}{optional && <span className="join-optional"> (optional)</span>}</label>
      </div>
      {/* Short fields sit side by side, so their hints go below to keep the inputs level. */}
      {hint && wide && <p className="join-hint" id={`${id}-hint`}>{hint}</p>}
      {children({ id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, defaultValue: state.values?.[name] ?? '' })}
      {hint && !wide && <p className="join-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="join-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

/** A textarea with a running character count, like the /join form's answers. */
export function CountedText({ max, defaultValue, required = true, ...props }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'defaultValue'> & { max: number; defaultValue: string }) {
  const [length, setLength] = useState(defaultValue.length);
  return (
    <div className="join-answer">
      <textarea {...props} defaultValue={defaultValue} maxLength={max} required={required} onChange={(event) => setLength(event.target.value.length)} />
      <span className="join-count" aria-hidden="true">{length} / {max}</span>
    </div>
  );
}
