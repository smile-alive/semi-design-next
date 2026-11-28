import * as SemiAI from '@fibrae/semi-ai-solid';
import * as SemiUI from '@fibrae/semi-ui-solid';

export default function AllExports() {
    return <p id="all-exports">{Object.keys(SemiUI).length + Object.keys(SemiAI).length}</p>;
}
