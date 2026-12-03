import { useCallback, useRef, useState } from "react";
import { ConfirmDialog } from "./Feedback.jsx";

export function useConfirmDialog() {
    const [options, setOptions] = useState(null);
    const resolver = useRef(null);

    const confirm = useCallback((nextOptions) => new Promise((resolve) => {
        resolver.current = resolve;
        setOptions(nextOptions);
    }), []);

    const resolve = useCallback((accepted) => {
        resolver.current?.(accepted);
        resolver.current = null;
        setOptions(null);
    }, []);

    return {
        confirm,
        dialog: <ConfirmDialog options={options} onResolve={resolve} />,
    };
}
