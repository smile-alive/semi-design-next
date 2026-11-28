import { Button } from '@fibrae/semi-ui-react';
import Hydrated from '../hydrated';

export default function Page() {
    return (
        <main>
            <Button id="tw-padding" className="p-0" theme="solid" type="primary">
                Tailwind padding
            </Button>
            <div id="tw-alpha" className="bg-semi-color-primary/50">
                alpha
            </div>
            <div theme-mode="dark">
                <div id="tw-dark" className="bg-white dark:bg-black">
                    dark
                </div>
            </div>
            <Hydrated />
        </main>
    );
}
