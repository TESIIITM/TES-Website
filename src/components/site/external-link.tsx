import type { AnchorHTMLAttributes, ReactNode } from 'react';

/** Said after the link text, so a screen reader user knows the link leaves the page. */
export const NEW_TAB_HINT = '(opens in a new tab)';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel' | 'aria-label'> & {
  href: string;
  children: ReactNode;
  /**
   * The link's accessible name, for links named by aria-label instead of their text: the hint has to
   * go inside the label, because an aria-label replaces the text a hidden span would add to.
   */
  label?: string;
};

/** A link that opens in a new tab and tells screen reader users so. */
export function ExternalLink({ href, label, children, ...rest }: Props) {
  return (
    <a {...rest} href={href} target="_blank" rel="noopener noreferrer" aria-label={label && `${label} ${NEW_TAB_HINT}`}>
      {children}
      {label ? null : <span className="sr-only"> {NEW_TAB_HINT}</span>}
    </a>
  );
}
