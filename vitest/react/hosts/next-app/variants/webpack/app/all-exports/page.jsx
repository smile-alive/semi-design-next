'use client';

import * as SemiAI from '@fibrae/semi-ai-react';
import * as SemiUI from '@fibrae/semi-ui-react';
import Hydrated from '../hydrated';

export default function Page() {
    return (
        <main>
            <p id="all-exports">{Object.keys(SemiUI).length + Object.keys(SemiAI).length}</p>
            <Hydrated />
        </main>
    );
}
