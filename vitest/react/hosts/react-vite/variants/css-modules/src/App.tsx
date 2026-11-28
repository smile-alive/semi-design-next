import { Button, Card } from '@fibrae/semi-ui-react';
import styles from './app.module.css';
import { useMarkHydrated } from './hydrated';

export function App() {
    useMarkHydrated();
    return (
        <>
            <Button id="sx-control" type="primary" theme="solid">
                Control
            </Button>
            <Button id="sx-padding" type="primary" theme="solid" className={styles.padding}>
                Primary
            </Button>
            <Card id="sx-card" classNames={{ body: styles.body }}>
                Body
            </Card>
        </>
    );
}
