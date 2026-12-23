import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Keep the posters in view where they are on screen across a toggle of edit mode.
 *
 * Edit mode draws the empty bands and the ambient lines the read-only wall does not, so
 * the same poster sits at a different height in each. Call the returned function as the
 * toggle is pressed: it notes where every poster in view is, and once the other wall has
 * rendered the page is scrolled by however far they moved.
 *
 * They do not all move alike when an empty band opens between two of them, or when one was
 * moved a moment ago and the read-only wall has not re-read it yet. The page follows the
 * weighted median, each poster counting for as much of it as was showing: what most of the
 * wall on screen agrees on, whatever a sliver under the band header or one jump would say.
 */
export function useHeldPlace(wallRef: RefObject<HTMLElement | null>, editing: boolean): () => void {
  const held = useRef<{ id: string; top: number; showing: number }[]>([]);

  useLayoutEffect(() => {
    const moved = held.current.flatMap(({ id, top, showing }) => {
      const poster = document.getElementById(id);
      return poster === null ? [] : [{ by: poster.getBoundingClientRect().top - top, showing }];
    });
    held.current = [];
    moved.sort((a, b) => a.by - b.by);
    let remaining = moved.reduce((sum, { showing }) => sum + showing, 0) / 2;
    for (const { by, showing } of moved) {
      remaining -= showing;
      if (remaining > 0) continue;
      window.scrollBy({ top: by, behavior: "instant" });
      break;
    }
  }, [editing]);

  return useCallback(() => {
    if (wallRef.current === null) return;
    const ceiling = underTheBandHeader(wallRef.current);
    held.current = [...wallRef.current.querySelectorAll(".ordering-slot")].flatMap((poster) => {
      const { top, bottom } = poster.getBoundingClientRect();
      const showing = Math.min(bottom, window.innerHeight) - Math.max(top, ceiling);
      return showing > 0 ? [{ id: poster.id, top, showing }] : [];
    });
  }, [wallRef]);
}

/** Where the wall starts to show, below the rail and the band header stuck under it. */
function underTheBandHeader(wall: HTMLElement): number {
  const header = wall.querySelector<HTMLElement>(".band-header");
  if (header === null) return 0;
  return parseFloat(getComputedStyle(header).top) + header.offsetHeight;
}
