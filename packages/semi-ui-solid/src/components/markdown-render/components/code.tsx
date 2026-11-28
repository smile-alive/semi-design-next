import { children, type JSX, Match, Switch, untrack } from 'solid-js';
import { cssClasses } from '@fibrae/semi-foundation/components/markdown-render/constants';
import MarkdownRenderFoundation from '@fibrae/semi-foundation/components/markdown-render/foundation';
import CodeHighlight from '../../code-highlight';
import { usePreContext } from '../context';

export interface MarkdownCodeProps {
    class?: string;
    children?: JSX.Element;
}

export default function Code(props: MarkdownCodeProps) {
    const pre = usePreContext();

    const resolved = children(() => props.children);

    const language = () => MarkdownRenderFoundation.getCodeLanguage(props.class);

    const text = () => {
        const content = resolved();
        return typeof content === 'string' ? content : undefined;
    };

    const highlighted = () => Boolean(language()) && text() !== undefined;

    // reported in the body, not a ref: the server runs no ref, and the pre reads this while it is created
    if (untrack(highlighted)) {
        pre?.markHighlighted();
    }

    return (
        <Switch fallback={<code class={`${cssClasses.PREFIX}-simple-code`}>{resolved()}</code>}>
            <Match when={highlighted()}>
                <CodeHighlight code={text() ?? ''} language={language()} lineNumber />
            </Match>
            <Match when={language()}>
                <code class={props.class}>{resolved()}</code>
            </Match>
        </Switch>
    );
}
