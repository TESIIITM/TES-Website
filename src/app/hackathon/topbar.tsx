import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Bricolage_Grotesque, IBM_Plex_Mono } from 'next/font/google';

// The /join page's fonts, so the hackathon pages read as the same family.
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--f-bricolage' });
const plex = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--f-plex' });

/** The frame of the hackathon pages: the /join page's palette, fonts and top bar. */
export function HackFrame({ actions, children }: { actions: ReactNode; children: ReactNode }) {
  return (
    <div className={`join-page hack-page ${bricolage.variable} ${plex.variable}`}>
      <header className="join-topbar">
        <Link className="brand" href="/" aria-label="The Enigma Society, home">
          <Image className="brand-compass" src="/assets/compass.svg" width={38} height={38} alt="" />
          <Image className="brand-wordmark" src="/assets/enigma-wordmark.png" width={104} height={44} alt="" />
        </Link>
        <div className="join-topbar-actions">{actions}</div>
      </header>
      {children}
    </div>
  );
}
