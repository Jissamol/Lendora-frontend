import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR = [
    "button:not(:disabled)",
    "a[href]",
    "input:not(:disabled)",
    "select:not(:disabled)",
    "textarea:not(:disabled)",
    '[tabindex]:not([tabindex="-1"])',
].join(", ");

export function useModalFocus(isOpen, dialogRef, onClose, initialFocusRef = null) {
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        const rootElement = document.getElementById("root");
        const hadInert = rootElement?.hasAttribute("inert") ?? false;

        document.body.style.overflow = "hidden";
        if (rootElement && !dialogRef.current?.closest("#root")) {
            rootElement.setAttribute("inert", "");
        }

        const focusTarget = initialFocusRef?.current
            || dialogRef.current?.querySelector(FOCUSABLE_SELECTOR)
            || dialogRef.current;
        if (focusTarget instanceof HTMLElement) {
            focusTarget.focus();
        }

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                event.preventDefault();
                onCloseRef.current();
                return;
            }
            if (event.key !== "Tab") return;

            const focusable = dialogRef.current?.querySelectorAll(FOCUSABLE_SELECTOR);
            if (!focusable?.length) {
                event.preventDefault();
                dialogRef.current?.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
                event.preventDefault();
                first.focus();
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
            if (rootElement && !hadInert) {
                rootElement.removeAttribute("inert");
            }
            if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) {
                previousFocus.focus();
            }
        };
    }, [isOpen, dialogRef, initialFocusRef]);
}
