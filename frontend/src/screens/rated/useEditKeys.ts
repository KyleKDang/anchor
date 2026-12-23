import { useEffect } from "react";

/**
 * E toggles edit mode from anywhere on the screen; Escape leaves it and never enters it.
 *
 * Escape means "get me out" everywhere else, so entering on it would be a surprise. During
 * a drag neither key does anything here, and the Escape that cancels the drag is claimed by
 * the wall itself before it reaches this listener.
 */
export function useEditKeys({
  available,
  editing,
  dragging,
  onToggle,
}: {
  /** Whether the toggle is on the screen at all: the keys exist exactly where it does. */
  available: boolean;
  editing: boolean;
  dragging: boolean;
  onToggle: () => void;
}) {
  useEffect(() => {
    if (!available || dragging) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (takesLetters(event.target)) return;
      // Caps Lock makes it "E" with no Shift held, and it is still the same key.
      const toggles = event.key.toLowerCase() === "e" || (event.key === "Escape" && editing);
      if (!toggles) return;
      event.preventDefault();
      onToggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [available, editing, dragging, onToggle]);
}

/** A control a letter means something to: text is typed into it, or it jumps to an option. */
function takesLetters(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.matches("select, textarea, input:not([type='checkbox'], [type='radio'])")
  );
}
