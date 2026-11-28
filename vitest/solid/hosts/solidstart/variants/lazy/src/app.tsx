import { Router } from '@solidjs/router';
import { FileRoutes } from '@solidjs/start/router';
import { onMount, Suspense } from 'solid-js';
import '@fibrae/semi-ui-solid/styles.css';
import '@fibrae/semi-ai-solid/styles.css';

export default function App() {
    return (
        <Router
            root={(props) => {
                onMount(() => document.body.setAttribute('data-hydrated', ''));
                return <Suspense>{props.children}</Suspense>;
            }}
        >
            <FileRoutes />
        </Router>
    );
}
