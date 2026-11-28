import { useEffect } from 'react';
import type { AppProps } from 'next/app';

export default function App({ Component, pageProps }: AppProps) {
    // Effects run only after hydration, which is what the runner waits for
    useEffect(() => {
        document.body.dataset.hydrated = '';
    }, []);
    return <Component {...pageProps} />;
}
