'use client';

import { useState } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { describe, Frame, valueOf } from '@/components/admin/fields';
import type { FormState } from '@/lib/admin/form-state';

type PasswordFieldProps = {
  name: string;
  label: string;
  state: FormState;
  hint?: ReactNode;
  className?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'type' | 'defaultValue'>;

/** A password input with a button that shows or hides what was typed. */
export function PasswordField({ name, label, state, hint, className, ...input }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const { errors, a11y } = describe(name, state, hint);
  return (
    <Frame name={name} label={label} hint={hint} errors={errors} className={`admin-password-field ${className ?? ''}`}>
      <div className="admin-password-control">
        <input id={name} name={name} type={visible ? 'text' : 'password'} defaultValue={valueOf(name, state)} {...a11y} {...input} />
        <button
          type="button"
          className="admin-password-toggle"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={name}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    </Frame>
  );
}
