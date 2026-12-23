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
 * moved a moment ago and the read-only wall has not re-read it yet. The median is what the
 * most of them agree on, so a single poster that jumped never drags the page after it.
 */
export function useHeldPlace(wallRef: RefObject<HTMLElement | null>, editing: boolean): () => void {
  const held = useRef<Map<string, number> | null>(null);

  useLayoutEffect(() => {
    const before = held.current;
    held.current = null;
    if (before === null) return;
    const moved: number[] = [];
    for (const [id, top] of before) {
      const poster = document.getElementById(id);
      if (poster !== null) moved.push(poster.getBoundingClientRect().top - top);
    }
    moved.sort((a, b) => a - b);
    const by = moved[Math.floor(moved.length / 2)];
    if (by !== undefined) window.scrollBy({ top: by, behavior: "instant" });
  }, [editing]);

  return useCallback(() => {
    if (wallRef.current === null) return;
    const inView = new Map<string, number>();
    for (const poster of wallRef.current.querySelectorAll(".ordering-slot")) {
      const { top, bottom } = poster.getBoundingClientRect();
      if (bottom > 0 && top < window.innerHeight) inView.set(poster.id, top);
    }
    held.current = inView;
  }, [wallRef]);
}
