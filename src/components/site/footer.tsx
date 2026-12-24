import Image from 'next/image';
import type { ReactNode } from 'react';
import { ArrowUpRight, BookOpen, Code2, GitPullRequest } from 'lucide-react';
import { Github, Instagram, Linkedin } from '@/components/brand-icons';
import type { SiteLinks } from '@/lib/content/types';
import { ContactDialog } from './contact-dialog';
import { ExternalLink } from './external-link';
import { FooterGraph } from './footer-graph';

type Tone = 'green' | 'purple' | 'blue';

function FooterLink({ href, icon, tone, children }: { href: string; icon: ReactNode; tone: Tone; children: string }) {
  return <ExternalLink href={href}><span className="footer-link-label"><span className="footer-icon" data-tone={tone}>{icon}</span>{children}</span> <ArrowUpRight size={16} /></ExternalLink>;
}

export function Footer({ links }: { links: SiteLinks }) {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <a className="footer-logo" href="#home" aria-label="The Enigma Society, back to top">
          <Image className="footer-compass" src="/assets/compass.svg" alt="" width={50} height={50} />
          <Image className="footer-wordmark" src="/assets/enigma-wordmark.png" alt="" width={150} height={62} />
        </a>
        <p>A place to learn openly and build together at ABV-IIITM Gwalior.</p>
        <div className="footer-cta"><span className="footer-label">Have an idea?</span><ContactDialog links={links} /></div>
      </div>
      <div className="footer-main">
        <nav className="footer-directory" aria-label="Footer navigation">
          <div>
            <span className="footer-label">Explore</span>
            <FooterLink href={links.repository} tone="green" icon={<Code2 size={16} aria-hidden />}>Website source</FooterLink>
            <FooterLink href={links.medium} tone="purple" icon={<BookOpen size={16} aria-hidden />}>Stories on Medium</FooterLink>
            <FooterLink href={links.contributionGuide} tone="blue" icon={<GitPullRequest size={16} aria-hidden />}>Contribution guide</FooterLink>
          </div>
          <div>
            <span className="footer-label">Connect</span>
            <FooterLink href={links.github} tone="green" icon={<Github size={16} aria-hidden />}>GitHub</FooterLink>
            <FooterLink href={links.instagram} tone="purple" icon={<Instagram size={16} aria-hidden />}>Instagram</FooterLink>
            <FooterLink href={links.linkedin} tone="blue" icon={<Linkedin size={16} aria-hidden />}>LinkedIn</FooterLink>
          </div>
        </nav>
        <div className="footer-statement"><FooterGraph /><h2>Open code.<br /><em>Open minds.</em></h2></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} The Enigma Society, ABV-IIITM Gwalior</span><a href="#home">Back to top ↑</a></div>
    </footer>
  );
}
