'use client';

import { CodeHighlight, JsonViewer, MarkdownRender } from '@fibrae/semi-ui-react';
import { AIChatDialogue } from '@fibrae/semi-ai-react';
import Hydrated from './hydrated';

// Without a registered language highlight() returns '' and shiki never loads
CodeHighlight.register({ languages: [() => import('shiki/langs/javascript.mjs')] });

// data: avatars keep headless Chromium from logging failed network loads
const avatar = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const roleConfig = {
    user: { name: 'User', avatar },
    assistant: { name: 'Assistant', avatar },
};
const chats = [
    { id: 'c1', role: 'user', content: 'dialogue-user-msg', status: 'completed' },
    { id: 'c2', role: 'assistant', content: '## dialogue-heading\n\ndialogue-assistant-msg', status: 'completed' },
];
const jsonValue = JSON.stringify({ jsonProbeKey: 'json-probe-value', n: 1 }, null, 2);

export default function Heavy() {
    return (
        <div>
            <CodeHighlight id="probe-code" code={'const codeProbe = 42;\n'} language="javascript" />
            <JsonViewer id="probe-json" value={jsonValue} width={400} height={120} />
            <MarkdownRender id="probe-md" format="md" raw={'# md-probe-heading\n\nmd-probe-text'} />
            <AIChatDialogue id="probe-dialogue" chats={chats} roleConfig={roleConfig} />
            <Hydrated />
        </div>
    );
}
