import { useLayoutEffect, useRef, useState, type RefObject } from "react";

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
 * whichever is showing.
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
  const away = useAlongTheWall(home, wall);
  const floating = away && !dragging;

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
    onClick: onToggle,
    children: editing ? "Done editing" : "Edit the wall",
  } as const;

  return (
    <>
      <button {...shared} ref={home} data-away={floating ? "true" : undefined} />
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
  toggle: RefObject<HTMLElement | null>,
  wall: RefObject<HTMLElement | null>,
): boolean {
  const [along, setAlong] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      if (toggle.current === null || wall.current === null) return;
      const top = parseFloat(getComputedStyle(toggle.current).scrollMarginTop);
      setAlong(
        toggle.current.getBoundingClientRect().bottom <= top &&
          wall.current.getBoundingClientRect().bottom > top,
      );
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    // The wall also changes height with nobody scrolling: a filter, a drop, edit mode.
    const resized = new ResizeObserver(measure);
    if (wall.current !== null) resized.observe(wall.current);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      resized.disconnect();
    };
  }, [toggle, wall]);

  return along;
}
