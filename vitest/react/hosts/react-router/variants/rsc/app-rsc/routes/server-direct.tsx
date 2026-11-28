// Semi imported straight into a Server Component, as the published package is meant to be used
import { Button } from '@fibrae/semi-ui-react';

export function ServerComponent() {
    return (
        <Button id="btn-primary" type="primary" theme="solid">
            ServerDirectButton
        </Button>
    );
}
