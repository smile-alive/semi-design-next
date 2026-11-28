import { onMount } from 'solid-js';
import { Button, Card } from '@fibrae/semi-ui-solid';
import * as stylex from '@stylexjs/stylex';

const styles = stylex.create({
    padding: { padding: 0 },
    body: { padding: 0 },
});

export default function App() {
    onMount(() => document.body.setAttribute('data-hydrated', ''));
    return (
        <main>
            <Button id="sx-control" theme="solid" type="primary">
                Control
            </Button>
            <Button id="sx-padding" {...stylex.attrs(styles.padding)} theme="solid" type="primary">
                Padding
            </Button>
            <Card id="sx-card" classNames={{ body: stylex.attrs(styles.body).class }}>
                Body
            </Card>
        </main>
    );
}
