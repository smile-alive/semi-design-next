import { Button, Card } from '@fibrae/semi-ui-react';
import { css } from '../styled-system/css';
import { useMarkHydrated } from './hydrated';

export function App() {
    useMarkHydrated();
    return (
        <>
            <Button id="sx-control" type="primary" theme="solid">
                Control
            </Button>
            <Button id="sx-padding" type="primary" theme="solid" className={css({ padding: '0' })}>
                Primary
            </Button>
            <Card id="sx-card" classNames={{ body: css({ padding: '0' }) }}>
                Body
            </Card>
        </>
    );
}
