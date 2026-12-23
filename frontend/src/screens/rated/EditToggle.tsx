import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

import { useEditKeys } from "./useEditKeys";
import { useHeldPlace } from "./useHeldPlace";

/**
 * The one way in and out of edit mode, in reach however far down the wall the owner is.
 *
 * The toggle lives in the controls at the top of the screen. Once it has scrolled out of
 * view above, the same toggle floats at the bottom of the screen for as long as any of the
 * wall is still in view, and steps aside while a poster is being dragged so it never
 * covers a place to drop (screens-and-flows.md, "Edit mode").
 *
 * The two are one control in two places, so only ever one of them is there: the other is
 * hidden from the screen and the accessibility tree alike, and keyboard focus goes with
 * whichever is showing. The keys live here too, so they work exactly where the toggle is.
 */
export function EditToggle({
  editing,
  dragging,
  wall,
  onToggle,
}: {
  editing: boolean;
  dragging: boolean;
  /** The section the wall is in, whose end is where the floating toggle stops. */
  wall: RefObject<HTMLElement | null>;
  onToggle: () => void;
}) {
  const home = useRef<HTMLButtonElement>(null);
  const float = useRef<HTMLButtonElement>(null);
  const holdPlace = useHeldPlace(wall, editing);
  const toggle = useCallback(() => {
    holdPlace();
    onToggle();
  }, [holdPlace, onToggle]);
  useEditKeys({ editing, dragging, onToggle: toggle });
  // After the held place on purpose: what it scrolls to decides which toggle shows, and
  // both have to land in the one commit.
  const along = useAlongTheWall(home, wall, editing);
  const floating = along && !dragging;

  // Runs in the commit that hides one of them, while the browser still has focus on it.
  useLayoutEffect(() => {
    const [from, to] = floating ? [home, float] : [float, home];
    if (document.activeElement === from.current) to.current?.focus({ preventScroll: true });
  }, [floating]);

  const shared = {
    type: "button",
    className: editing ? "button" : "button secondary",
    "aria-pressed": editing,
    "aria-keyshortcuts": editing ? "E Escape" : "E",
    title: editing ? "Shortcut: E or Esc" : "Shortcut: E",
    onClick: toggle,
    children: editing ? "Done editing" : "Edit the wall",
  } as const;

  return (
    <>
      <button {...shared} ref={home} data-floating={floating ? "true" : undefined} />
      <div className="edit-float" hidden={!floating}>
        <button {...shared} ref={float} />
      </div>
    </>
  );
}

/**
 * Whether the owner is somewhere along the wall with its controls' toggle out of view above.
 *
 * Measured rather than observed, because what counts as out of view is under the sticky
 * rail, whose height changes with the breakpoint. The toggle carries that height as its
 * `scroll-margin-top`, so the stylesheet stays the one place that knows it.
 */
function useAlongTheWall(
  toggleRef: RefObject<HTMLElement | null>,
  wallRef: RefObject<HTMLElement | null>,
  editing: boolean,
): boolean {
  const [along, setAlong] = useState(false);

  const measure = useCallback(() => {
    if (toggleRef.current === null || wallRef.current === null) return;
    const top = parseFloat(getComputedStyle(toggleRef.current).scrollMarginTop);
    setAlong(
      toggleRef.current.getBoundingClientRect().bottom <= top &&
        wallRef.current.getBoundingClientRect().bottom > top,
    );
  }, [toggleRef, wallRef]);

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
