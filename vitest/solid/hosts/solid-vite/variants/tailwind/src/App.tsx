import { onMount } from 'solid-js';
import { Button } from '@fibrae/semi-ui-solid';

export default function App() {
    onMount(() => document.body.setAttribute('data-hydrated', ''));
    return (
        <main>
            <Button id="tw-padding" class="p-0" theme="solid" type="primary">
                Padding
            </Button>
            <div id="tw-alpha" class="bg-semi-color-primary/50">
                Alpha
            </div>
            <div theme-mode="dark">
                <div id="tw-dark" class="bg-white dark:bg-black">
                    Dark
                </div>
            </div>
        </main>
    );
}
