import { describe, expect, it } from 'vitest';
import { instagramPostUrl, readInstagramNews, readInstagramPost } from '@/lib/admin/instagram-post';

describe('instagramPostUrl', () => {
  it('stores posts and reels in one form', () => {
    expect(instagramPostUrl('https://www.instagram.com/p/DebyxJhpKvD/')).toBe('https://www.instagram.com/p/DebyxJhpKvD/');
    expect(instagramPostUrl('https://instagram.com/tes_iiitm/p/DeFjXczE841?igsh=abc')).toBe('https://www.instagram.com/p/DeFjXczE841/');
    expect(instagramPostUrl('https://www.instagram.com/reel/C1a-b_2/')).toBe('https://www.instagram.com/reel/C1a-b_2/');
  });

  it('refuses profiles, other hosts, and plain http', () => {
    expect(instagramPostUrl('https://www.instagram.com/tes_iiitm/')).toBeNull();
    expect(instagramPostUrl('https://evil.com/p/abc/')).toBeNull();
    expect(instagramPostUrl('https://instagram.com.evil.com/p/abc/')).toBeNull();
    expect(instagramPostUrl('http://www.instagram.com/p/abc/')).toBeNull();
    expect(instagramPostUrl('not a link')).toBeNull();
  });
});

describe('readInstagramPost', () => {
  it('reads the caption and date from the preview summary', () => {
    const post = readInstagramPost({
      title: 'The Enigma Society IIITM on Instagram: "ignored"',
      summary: '14 likes, 0 comments - tes_iiitm on October 3, 2026: "𝗜𝗻𝘁𝗿𝗼𝗱𝘂𝗰𝗶𝗻𝗴 Tuesday Tech News\nby TES".',
      summaryFirstLine: null,
      source: 'Instagram',
      imageUrl: null,
    });
    expect(post).toEqual({ caption: 'Introducing Tuesday Tech News by TES', postedOn: '2026-10-03' });
  });

  it('falls back to the title when the summary has no date', () => {
    const post = readInstagramPost({ title: 'TES on Instagram: "GSoC 2026 🎉"', summary: null, summaryFirstLine: null, source: 'Instagram', imageUrl: null });
    expect(post).toEqual({ caption: 'GSoC 2026 🎉', postedOn: null });
  });

  it('drops Markdown asterisks from the caption', () => {
    const post = readInstagramPost({ title: null, summary: 'tes_iiitm on January 30, 2026: "**Tuesday Tech News** and *Tech Lekhan* 2*3"', summaryFirstLine: null, source: 'Instagram', imageUrl: null });
    expect(post.caption).toBe('Tuesday Tech News and Tech Lekhan 2*3');
  });
});

describe('readInstagramNews', () => {
  const description = '17 likes, 0 comments - tes_iiitm on November 24, 2026: "**Tuesday Tech News | 18–24 November 2026**\n\nJensen Huang returns to NVIDIA."';

  it('uses the caption’s first line as the headline and the rest as the summary', () => {
    const news = readInstagramNews({
      title: 'The Enigma Society IIITM on Instagram: "Tuesday Tech News | 18–24 November 2026 Jensen…"',
      summary: description.replace(/\s+/g, ' '),
      summaryFirstLine: description.split('\n')[0],
      source: 'Instagram',
      imageUrl: null,
    });
    expect(news).toEqual({ title: 'Tuesday Tech News | 18–24 November 2026', summary: 'Jensen Huang returns to NVIDIA.', source: 'Instagram' });
  });

  it('falls back to the caption, then the page title', () => {
    const oneLine = 'tes_iiitm on May 9, 2026: "GSoC 2026 results"';
    expect(readInstagramNews({ title: 'x', summary: oneLine, summaryFirstLine: oneLine, source: null, imageUrl: null }))
      .toEqual({ title: 'GSoC 2026 results', summary: null, source: 'Instagram' });
    expect(readInstagramNews({ title: 'TES on Instagram', summary: null, summaryFirstLine: null, source: null, imageUrl: null }))
      .toEqual({ title: 'TES on Instagram', summary: null, source: 'Instagram' });
  });
});
