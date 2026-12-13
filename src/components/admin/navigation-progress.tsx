'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { rememberPage } from './back-link';

/**
 * A thin line across the top of the dashboard from the moment a link inside it is
 * clicked (or a search is sent) until the next page is on screen, and the clicked link
 * marked as pending. Without it, a slow server answer looks like a dead click: changing
 * only the filter or sort keeps the old page up, and even a new page waits for the server.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [pending, setPending] = useState(false);

  // The new page is on screen: clear the line and the marked link.
  const [shown, setShown] = useState(`${pathname}?${search}`);
  if (shown !== `${pathname}?${search}`) {
    setShown(`${pathname}?${search}`);
    setPending(false);
  }
  // Lets the back pill step back in history when it points at the page just left.
  useEffect(() => {
    rememberPage(search ? `${pathname}?${search}` : pathname);
  }, [pathname, search]);

  useEffect(() => {
    if (!pending) document.querySelectorAll('[data-pending]').forEach((element) => element.removeAttribute('data-pending'));
  }, [pending]);

  useEffect(() => {
    const start = (element: Element | null) => {
      element?.setAttribute('data-pending', '');
      setPending(true);
    };
    const onClick = (event: MouseEvent) => {
      // Runs before Next's Link, which cancels the browser's own navigation, so that is not checked here.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest('a');
      if (!link || link.target || link.hasAttribute('download')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith('/admin')) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      start(link);
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement;
      // Searches and filters are GET forms; Server Actions show their own pending state.
      if (form.method.toLowerCase() === 'get' && !event.defaultPrevented) start(event.submitter);
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit);
    };
  }, []);

  // Never stuck: if a page fails to arrive, the line goes after a while.
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setPending(false), 20_000);
    return () => clearTimeout(timer);
  }, [pending]);

  return <div className="admin-progress" data-active={pending || undefined} role="progressbar" aria-hidden={!pending} aria-label="Loading the next page" />;
}
