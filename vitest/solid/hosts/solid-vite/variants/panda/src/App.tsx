import { onMount } from 'solid-js';
import { Button, Card } from '@fibrae/semi-ui-solid';
import { css } from '../styled-system/css';

export default function App() {
    onMount(() => document.body.setAttribute('data-hydrated', ''));
    return (
        <main>
            <Button id="sx-control" theme="solid" type="primary">
                Control
            </Button>
            <Button id="sx-padding" class={css({ padding: '0' })} theme="solid" type="primary">
                Padding
            </Button>
            <Card id="sx-card" classNames={{ body: css({ padding: '0' }) }}>
                Body
            </Card>
        </main>
    );
}
