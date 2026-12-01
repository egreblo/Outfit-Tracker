/** Ključevi React Query keša na jednom mjestu (da se nikad ne razilaze). */
export const keys = {
  items: ['items'] as const,
  item: (id: string) => ['items', id] as const,
  wears: ['wears'] as const,
  profile: ['profile'] as const,
  weather: (lat: number | null, lon: number | null) => ['weather', lat, lon] as const,
  image: (key: string | null) => ['image', key] as const,
  session: ['session'] as const,
};
