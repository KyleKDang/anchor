import { useEffect } from "react";

/**
 * E toggles edit mode wherever the page is scrolled; Escape leaves it and never enters it.
 * Both stand aside while focus is in a control that takes letters.
 *
 * Escape means "get me out" everywhere else, so entering on it would be a surprise. During
 * a drag neither key does anything here, and the Escape that cancels the drag is claimed by
 * the wall itself before it reaches this listener.
 */
export function useEditKeys({
  dragging,
  onToggle,
  onLeave,
}: {
  dragging: boolean;
  onToggle: () => void;
  /** Leaves edit mode, and does nothing outside it. */
  onLeave: () => void;
}) {
  useEffect(() => {
    if (dragging) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (takesLetters(event.target)) return;
      // Caps Lock makes it "E" with no Shift held, and it is still the same key.
      if (event.key.toLowerCase() === "e") onToggle();
      else if (event.key === "Escape") onLeave();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dragging, onToggle, onLeave]);
}

/** A control a letter means something to: text is typed into it, or it jumps to an option. */
function takesLetters(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.matches("select, textarea, input:not([type='checkbox'], [type='radio'])")
  );
}
