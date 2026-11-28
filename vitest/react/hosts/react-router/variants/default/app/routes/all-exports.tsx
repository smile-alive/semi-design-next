import * as SemiAI from '@fibrae/semi-ai-react';
import * as SemiUI from '@fibrae/semi-ui-react';

export default function AllExports() {
    return <p id="all-exports">{Object.keys(SemiUI).length + Object.keys(SemiAI).length}</p>;
}
