/** Ask Unsplash for the size we actually draw, so cards stay sharp and light. */
export function photo(url: string | null | undefined, w: number, h?: number): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname !== 'images.unsplash.com') return url;
    u.searchParams.set('w', String(w));
    if (h) {
      u.searchParams.set('h', String(h));
      u.searchParams.set('fit', 'crop');
      if (!u.searchParams.has('crop')) u.searchParams.set('crop', 'faces');
    } else {
      u.searchParams.delete('h');
    }
    u.searchParams.set('q', '80');
    u.searchParams.set('auto', 'format');
    return u.toString();
  } catch {
    return url;
  }
}

export const unsplash = (id: string, w: number) => `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;
