import { Button } from '@fibrae/semi-ui-react';
import { useMarkHydrated } from './hydrated';

export function App() {
    useMarkHydrated();
    return (
        <>
            <Button id="tw-padding" type="primary" theme="solid" className="p-0">
                Primary
            </Button>
            <div id="tw-alpha" className="bg-semi-color-primary/50">
                Alpha
            </div>
            <div theme-mode="dark">
                <div id="tw-dark" className="bg-white dark:bg-black">
                    Dark
                </div>
            </div>
        </>
    );
}
