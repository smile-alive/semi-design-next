import { Button } from '@fibrae/semi-ui-solid';

export default function Tailwind() {
    return (
        <main>
            <Button id="tw-padding" class="p-0" theme="solid" type="primary">
                Tailwind padding
            </Button>
            <div id="tw-alpha" class="bg-semi-color-primary/50">
                alpha
            </div>
            <div theme-mode="dark">
                <div id="tw-dark" class="bg-white dark:bg-black">
                    dark
                </div>
            </div>
        </main>
    );
}
