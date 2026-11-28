import { clientOnly } from '@solidjs/start';

// Client-only: the page checks the browser's dependency pre-bundle, not server rendering
const ChatParts = clientOnly(() => import('../chat-parts'));

export default function Home() {
    return (
        <main>
            <ChatParts />
        </main>
    );
}
