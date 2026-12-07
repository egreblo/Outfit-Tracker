import { useEffect } from 'react';

/**
 * Boja sustavske trake (statusna i adresna traka preglednika, naslovna traka instalirane aplikacije) dok je
 * ekran otvoren. Zatvaranjem ekrana vraća se prijašnja boja iz index.html.
 * Služi tamnim ekranima (kamera), da traka na vrhu ne bude svijetla mrlja iznad njih.
 */
export function useThemeColor(color: string) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const previous = meta.content;
    meta.content = color;
    return () => {
      meta.content = previous;
    };
  }, [color]);
}
