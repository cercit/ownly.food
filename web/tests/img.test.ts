import { describe, expect, it } from 'vitest';
import { imgSrc, imgSrcSet } from '../src/lib/img.ts';

const P = 'https://images.pexels.com/photos/4224314/pexels-photo-4224314.jpeg';

describe('image sizing', () => {
  it('asks Pexels for a compressed resized copy', () =>
    expect(imgSrc(P, 640)).toBe(P + '?auto=compress&cs=tinysrgb&w=640'));
  it('replaces any existing Pexels query', () =>
    expect(imgSrc(P + '?w=4000', 320)).toBe(P + '?auto=compress&cs=tinysrgb&w=320'));
  it('leaves other hosts alone', () =>
    expect(imgSrc('https://example.com/a.jpg', 640)).toBe('https://example.com/a.jpg'));
  it('builds a srcset for Pexels', () =>
    expect(imgSrcSet(P, [320, 640])).toBe(`${P}?auto=compress&cs=tinysrgb&w=320 320w, ${P}?auto=compress&cs=tinysrgb&w=640 640w`));
  it('gives no srcset for other hosts', () =>
    expect(imgSrcSet('https://example.com/a.jpg', [320])).toBeUndefined());
});
