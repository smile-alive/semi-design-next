import { clientOnly } from '@solidjs/start';

// Client-only on purpose: the page checks that dynamically imported dependencies load in the browser
const LazyParts = clientOnly(() => import('../lazy-parts'));

export default function Lazy() {
    return (
        <main>
            <LazyParts />
        </main>
    );
}
