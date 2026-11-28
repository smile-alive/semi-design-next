'use client';

import { useEffect } from 'react';

// Appears only after hydration: the effect never runs on the server
export function Hydrated() {
    useEffect(() => {
        document.body.dataset.hydrated = '';
    }, []);
    return null;
}
