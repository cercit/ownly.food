// Restaurant and dish photos are Pexels originals (up to 2.4 MB each).
// Pexels serves resized, compressed copies via query params, so ask for the size we show.
const isPexels = (url: string) => url.startsWith('https://images.pexels.com/');

export function imgSrc(url: string, width: number): string {
  if (!isPexels(url)) return url;
  return `${url.split('?')[0]}?auto=compress&cs=tinysrgb&w=${width}`;
}

export function imgSrcSet(url: string, widths: number[]): string | undefined {
  if (!isPexels(url)) return undefined;
  return widths.map(w => `${imgSrc(url, w)} ${w}w`).join(', ');
}
