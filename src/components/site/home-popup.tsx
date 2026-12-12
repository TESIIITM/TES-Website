'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ART } from '@/app/hackathon/art';
import type { SitePopup } from '@/lib/content/types';

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  calendar: icon('M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5V5M10.5 2.5V5'),
  people: icon('M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.5 13.5c.4-2.6 2.2-4 4.5-4s4.1 1.4 4.5 4M11 7.5a2 2 0 1 0 0-4M12 9.6c1.4.4 2.3 1.6 2.5 3.9'),
  cap: icon('M1.5 6.5L8 3.5l6.5 3L8 9.5zM4 7.8v3.2c1 1 2.4 1.5 4 1.5s3-.5 4-1.5V7.8M14.5 6.5v4'),
};

const STORAGE_KEY = 'tes-popup-seen';

function seen(version: string): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === version;
  } catch {
    return false;
  }
}

function remember(version: string) {
  try {
    localStorage.setItem(STORAGE_KEY, version);
  } catch {
    // Private windows may refuse; the popup then shows again next time.
  }
}

/**
 * The popup an admin turns on in the dashboard. It opens shortly after the page
 * settles, once per visitor; editing its words gives it a new version, which
 * shows again.
 */
export function HomePopup({ popup }: { popup: SitePopup }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (seen(popup.version)) return;
    const timer = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(timer);
  }, [popup.version]);

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) remember(popup.version);
  };
  const external = popup.href.startsWith('https://');

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        {/* Focus the card, not the close button, so no focus ring shows before anyone has used the keyboard. */}
        <Dialog.Content className="site-popup" onOpenAutoFocus={(event) => { event.preventDefault(); (event.currentTarget as HTMLElement).focus(); }}>
          <div className="site-popup-top">
            <span className="site-popup-brand">
              <Image className="site-popup-compass" src="/assets/compass.svg" width={34} height={34} alt="" />
              <Image className="site-popup-wordmark" src="/assets/enigma-wordmark.png" width={86} height={36} alt="The Enigma Society" />
            </span>
            <Dialog.Close className="site-popup-close" aria-label="Close"><X size={18} /></Dialog.Close>
          </div>
          <div className="site-popup-head">
            <Dialog.Title>{popup.title}</Dialog.Title>
            <div className="site-popup-art" aria-hidden="true">{ART.about}</div>
          </div>
          <Dialog.Description>{popup.body}</Dialog.Description>
          {popup.facts.length > 0 && (
            <ul className="site-popup-facts">
              {popup.facts.map((fact) => <li key={fact.text}>{ICONS[fact.icon]}{fact.text}</li>)}
            </ul>
          )}
          <div className="site-popup-actions">
            <a className="site-popup-button" href={popup.href} onClick={() => remember(popup.version)} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{popup.buttonLabel}</a>
            <Dialog.Close className="site-popup-later">Not now</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
