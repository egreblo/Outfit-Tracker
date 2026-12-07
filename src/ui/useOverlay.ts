import { useEffect, type RefObject } from 'react';

interface OverlayOptions {
  /** Poziva se pritiskom na Escape. */
  onEscape: () => void;
  /** Element koji dobiva fokus kad se prekrivač otvori (npr. gumb za zatvaranje). */
  focusRef?: RefObject<HTMLElement | null>;
}

/**
 * Ponašanje prekrivača preko cijelog ekrana: Escape ga zatvara, stranica ispod se ne pomiče, fokus ide na
 * zadani element i vraća se na prijašnji kad se prekrivač zatvori.
 */
export function useOverlay({ onEscape, focusRef }: OverlayOptions) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEscape]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    focusRef?.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [focusRef]);
}
