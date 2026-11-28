import { AIChatInput } from '@fibrae/semi-ai-solid';
import { CodeHighlight, Lottie, MarkdownRender } from '@fibrae/semi-ui-solid';

const animationData = { v: '5.7.4', fr: 30, ip: 0, op: 30, w: 100, h: 100, layers: [] };
// The grammar is inline because the app does not depend on shiki; the themes still come from its dynamic imports
const probeGrammar = { name: 'probe', scopeName: 'source.probe', repository: {}, patterns: [{ name: 'keyword', match: '\\b(?:const)\\b' }] };

export default function LazyParts() {
    return (
        <>
            <div id="lottie-box">
                <Lottie params={{ animationData, loop: false, autoplay: false }} width="100px" height="100px" />
            </div>
            <div id="md-box">
                <MarkdownRender format="md" raw={'# MdTitle\n\n- MdItem'} />
            </div>
            <div id="mdx-box">
                <MarkdownRender format="mdx" raw={'# MdxTitle\n\n<b>MdxBold</b>'} />
            </div>
            <div id="code-box">
                <CodeHighlight code={'const answer = 42;'} language="probe" languages={[probeGrammar]} />
            </div>
            <div id="ai-box">
                <AIChatInput />
            </div>
        </>
    );
}
