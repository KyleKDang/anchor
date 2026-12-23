import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

import { useEditKeys } from "./useEditKeys";
import { useHeldPlace } from "./useHeldPlace";

/**
 * The one way in and out of edit mode, in reach however far down the wall the owner is.
 *
 * The toggle sits in the controls at the top of the screen. Once its place there has scrolled
 * out of view above, it floats at the bottom of the screen for as long as any of the wall is still
 * in view, and steps aside while a poster is being dragged so it never covers a place to
 * drop (screens-and-flows.md, "Edit mode").
 *
 * It is one button that moves, never a second one: there is nothing to swap, so focus stays
 * on it and a press can never land on a copy that has just gone. While it floats a blank of
 * the same size keeps its place, so nothing in the controls reflows. The keys live here too,
 * so they work exactly where the toggle is.
 */
export function EditToggle({
  editing,
  dragging,
  wall,
  isEditing,
  onToggle,
}: {
  editing: boolean;
  dragging: boolean;
  /** The section the wall is in, whose end is where the toggle stops floating. */
  wall: RefObject<HTMLElement | null>;
  /** Whether edit mode is on at this instant, which `editing` can lag by a render. */
  isEditing: () => boolean;
  onToggle: () => void;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const holdPlace = useHeldPlace(wall, editing);
  const toggle = useCallback(() => {
    holdPlace();
    onToggle();
  }, [holdPlace, onToggle]);
  // Asked at the press, not read off the last render: an Escape hard on the heels of the
  // press that left edit mode would otherwise toggle it straight back on.
  const leave = useCallback(() => {
    if (isEditing()) toggle();
  }, [isEditing, toggle]);
  useEditKeys({ dragging, onToggle: toggle, onLeave: leave });
  // After the held place on purpose: where that scrolls to decides whether this floats, and
  // both have to land in the one commit.
  const floating = useAlongTheWall(slot, wall, editing) && !dragging;
  const label = editing ? "Done editing" : "Edit the wall";

  return (
    <div className="edit-slot" ref={slot}>
      {floating && (
        <span className="button edit-blank" aria-hidden="true">
          {label}
        </span>
      )}
      <button
        type="button"
        className={editing ? "button" : "button secondary"}
        aria-pressed={editing}
        aria-keyshortcuts={editing ? "E Escape" : "E"}
        title={editing ? "Shortcut: E or Esc" : "Shortcut: E"}
        data-floating={floating ? "true" : undefined}
        onClick={toggle}
      >
        {label}
      </button>
    </div>
  );
}

/**
 * Whether the owner is somewhere along the wall with the toggle's own place out of view above.
 *
 * Measured rather than observed, because what counts as out of view is under the sticky
 * rail, whose height changes with the breakpoint. The slot carries that height as its
 * `scroll-margin-top`, so the stylesheet stays the one place that knows it.
 */
function useAlongTheWall(
  slotRef: RefObject<HTMLElement | null>,
  wallRef: RefObject<HTMLElement | null>,
  editing: boolean,
): boolean {
  const [along, setAlong] = useState(false);

  const measure = useCallback(() => {
    if (slotRef.current === null || wallRef.current === null) return;
    const top = parseFloat(getComputedStyle(slotRef.current).scrollMarginTop);
    setAlong(
      slotRef.current.getBoundingClientRect().bottom <= top &&
        wallRef.current.getBoundingClientRect().bottom > top,
    );
  }, [slotRef, wallRef]);

  useLayoutEffect(measure, [measure, editing]);

  // Not a layout effect: the wall comes after its controls, and on the first render its ref
  // is not attached until every layout effect above it has run.
  useEffect(() => {
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    // The wall also changes height with nobody scrolling: a filter, a drop, a re-read.
    const resized = new ResizeObserver(measure);
    if (wallRef.current !== null) resized.observe(wallRef.current);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      resized.disconnect();
    };
  }, [measure, wallRef]);

  return along;
}
