import { useEffect } from 'react';

// Set from an effect, so it exists only once React has mounted
export function useMarkHydrated() {
    useEffect(() => {
        document.body.dataset.hydrated = '';
    }, []);
}
