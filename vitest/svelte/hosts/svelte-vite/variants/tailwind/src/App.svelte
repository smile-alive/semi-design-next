<script lang="ts">
    import { onMount } from 'svelte';
    import { Button } from '@fibrae/semi-ui-svelte';

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

<main>
    <Button id="tw-padding" class="p-0" theme="solid" type="primary">Padding</Button>
    <div id="tw-alpha" class="bg-semi-color-primary/50">Alpha</div>
    <div theme-mode="dark">
        <div id="tw-dark" class="bg-white dark:bg-black">Dark</div>
    </div>
</main>
