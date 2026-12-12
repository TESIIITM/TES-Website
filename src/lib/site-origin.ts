import 'server-only';
import { headers } from 'next/headers';

/** The site's own address, as the browser reached it, for links and images in emails. */
export async function siteOrigin(): Promise<string> {
  const list = await headers();
  const host = list.get('x-forwarded-host') ?? list.get('host') ?? 'the-enigma-society.vercel.app';
  const protocol = list.get('x-forwarded-proto') ?? (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
  return `${protocol}://${host}`;
}

/** The TES logo for emails: a PNG, since email apps do not show SVG. */
export function emailLogoUrl(origin: string): string {
  return new URL('/assets/email-logo.png', origin).toString();
}
