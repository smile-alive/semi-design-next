import { Suspense } from 'react';
import Demo from '../semi-demo';

// Prerendering would resolve the Suspense boundary at build time, leaving nothing to stream
export const dynamic = 'force-dynamic';

async function Slow() {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return <Demo />;
}

export default function Page() {
    return (
        <main>
            <p>stream shell</p>
            <Suspense fallback={<p>stream fallback</p>}>
                <Slow />
            </Suspense>
        </main>
    );
}
