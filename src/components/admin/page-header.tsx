import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';

type Props = {
  title: string;
  /** A short line under the title, such as a roll number and year. */
  meta?: ReactNode;
  description?: ReactNode;
  action?: { href: string; label: string };
  back?: { href: string; label: string };
};

export function PageHeader({ title, meta, description, action, back }: Props) {
  return (
    <header className="admin-page-header">
      <div>
        {back && <Link className="admin-back" href={back.href}><ArrowLeft size={14} aria-hidden="true" /> {back.label}</Link>}
        <h1>{title}</h1>
        {meta && <p className="admin-page-meta">{meta}</p>}
        {description && <p>{description}</p>}
      </div>
      {action && <Link className="admin-button" href={action.href}>{action.label.startsWith('Add ') && <Plus size={16} aria-hidden="true" />}{action.label}</Link>}
    </header>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="admin-empty">{children}</div>;
}
