import { useEffect, useRef } from "react";

interface DialogFocusOptions {
  initialFocusSelector?: string;
  initialFocusContainer?: boolean;
  restoreFocusSelector?: string;
}

export function useDialogFocus<T extends HTMLElement>(onClose: () => void, options: DialogFocusOptions = {}) {
  const dialogRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  const optionsRef = useRef(options);
  onCloseRef.current = onClose;
  optionsRef.current = options;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    const dialogElement = dialog;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector = "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex='-1'])";
    const focusable = () => Array.from(dialogElement.querySelectorAll<HTMLElement>(focusableSelector));
    const requestedInitialFocus = optionsRef.current.initialFocusContainer
      ? dialogElement
      : optionsRef.current.initialFocusSelector
        ? dialogElement.querySelector<HTMLElement>(optionsRef.current.initialFocusSelector)
        : null;
    (requestedInitialFocus ?? focusable()[0] ?? dialogElement).focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const elements = focusable();
      if (elements.length === 0) {
        event.preventDefault();
        dialogElement.focus();
        return;
      }
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const restoreSelector = optionsRef.current.restoreFocusSelector;
      if (restoreSelector) {
        window.setTimeout(() => {
          const activeElement = document.activeElement;
          if (
            activeElement instanceof HTMLElement &&
            activeElement !== document.body &&
            activeElement.isConnected
          ) {
            return;
          }
          const fallback = document.querySelector<HTMLElement>(restoreSelector);
          if (fallback) {
            fallback.focus();
          } else if (previouslyFocused?.isConnected) {
            previouslyFocused.focus();
          }
        }, 0);
        return;
      }
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  return dialogRef;
}
