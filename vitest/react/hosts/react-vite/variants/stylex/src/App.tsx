import { Button, Card } from '@fibrae/semi-ui-react';
import * as stylex from '@stylexjs/stylex';

const styles = stylex.create({
    padding: { padding: 0 },
    body: { padding: 0 },
});
import { useMarkHydrated } from './hydrated';

export function App() {
    useMarkHydrated();
    return (
        <>
            <Button id="sx-control" type="primary" theme="solid">
                Control
            </Button>
            <Button id="sx-padding" type="primary" theme="solid" {...stylex.props(styles.padding)}>
                Primary
            </Button>
            <Card id="sx-card" classNames={{ body: stylex.props(styles.body).className }}>
                Body
            </Card>
        </>
    );
}
