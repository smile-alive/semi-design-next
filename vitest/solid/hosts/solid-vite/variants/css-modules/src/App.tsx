import { onMount } from 'solid-js';
import { Button, Card } from '@fibrae/semi-ui-solid';
import styles from './app.module.css';

export default function App() {
    onMount(() => document.body.setAttribute('data-hydrated', ''));
    return (
        <main>
            <Button id="sx-control" theme="solid" type="primary">
                Control
            </Button>
            <Button id="sx-padding" class={styles.padding} theme="solid" type="primary">
                Padding
            </Button>
            <Card id="sx-card" classNames={{ body: styles.body }}>
                Body
            </Card>
        </main>
    );
}
