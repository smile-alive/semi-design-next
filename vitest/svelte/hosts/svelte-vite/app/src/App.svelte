<script lang="ts">
    import { onMount } from 'svelte';
    import { Button, Switch } from '@fibrae/semi-ui-svelte';

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

<main>
    <Button id="btn-primary" theme="solid" type="primary">Primary</Button>
    <Switch aria-label="switch" />
</main>
