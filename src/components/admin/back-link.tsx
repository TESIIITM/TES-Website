'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';
import { ArrowLeft } from 'lucide-react';

// The dashboard page shown before this one, kept by NavigationProgress as pages change.
let previous: string | null = null;
let current: string | null = null;

export function rememberPage(url: string) {
  if (url === current) return;
  previous = current;
  current = url;
}

/**
 * The back pill. When the page it points to is the one just left, it steps back in
 * history instead: the router keeps that page, so it shows at once, with its filters
 * and search, rather than waiting for the server to render the list again.
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  const router = useRouter();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !previous) return;
    if (new URL(previous, location.href).pathname !== new URL(href, location.href).pathname) return;
    event.preventDefault();
    router.back();
  };

  return <Link className="admin-back" href={href} onClick={onClick}><ArrowLeft size={14} aria-hidden="true" /> {label}</Link>;
}
