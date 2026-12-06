import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";

export function LoadingState({ label }) {
    return (
        <p className="ui-loading" role="status">
            <span className="ui-loading-spinner" aria-hidden="true" />
            <span>{label}</span>
        </p>
    );
}

export function SkeletonGrid({ count = 6, className = "" }) {
    return (
        <div className={`ui-skeleton-grid ${className}`} aria-hidden="true">
            {Array.from({ length: count }, (_, index) => (
                <div className="ui-skeleton-card" key={index}>
                    <div className="ui-skeleton-image" />
                    <div className="ui-skeleton-content">
                        <div className="ui-skeleton-line short" />
                        <div className="ui-skeleton-line" />
                        <div className="ui-skeleton-line medium" />
                        <div className="ui-skeleton-line footer" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function ConfirmDialog({ options, onResolve }) {
    const dialogRef = useRef(null);
    const cancelRef = useRef(null);
    const resolveRef = useRef(onResolve);

    useEffect(() => {
        resolveRef.current = onResolve;
    }, [onResolve]);

    useEffect(() => {
        if (!options) return undefined;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        cancelRef.current?.focus();

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                event.preventDefault();
                resolveRef.current(false);
                return;
            }
            if (event.key !== "Tab") return;
            const focusable = dialogRef.current?.querySelectorAll(
                'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
            );
            if (!focusable?.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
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
            document.body.style.overflow = previousOverflow;
            if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) {
                previousFocus.focus();
            }
        };
    }, [options]);

    if (!options) return null;
    return createPortal(
        <div className="ui-dialog-backdrop" onMouseDown={(event) => {
            if (event.target === event.currentTarget) onResolve(false);
        }}>
            <section
                className="ui-confirm-dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="ui-confirm-title"
                aria-describedby="ui-confirm-description"
                ref={dialogRef}
            >
                <h2 id="ui-confirm-title">{options.title}</h2>
                <p id="ui-confirm-description">{options.message}</p>
                <div className="ui-confirm-actions">
                    <button className="ui-confirm-cancel" type="button" ref={cancelRef} onClick={() => onResolve(false)}>
                        Cancel
                    </button>
                    <button
                        className={`ui-confirm-accept${options.danger ? " danger" : ""}`}
                        type="button"
                        onClick={() => onResolve(true)}
                    >
                        {options.confirmLabel || "Continue"}
                    </button>
                </div>
            </section>
        </div>,
        document.body,
    );
}
