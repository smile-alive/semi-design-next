<script lang="ts">
    import { onMount } from 'svelte';
    import { Button, Card } from '@fibrae/semi-ui-svelte';
    import { css } from '../styled-system/css';

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

<main>
    <Button id="sx-control" theme="solid" type="primary">Control</Button>
    <Button id="sx-padding" class={css({ padding: '0' })} theme="solid" type="primary">Padding</Button>
    <Card id="sx-card" classNames={{ body: css({ padding: '0' }) }}>Body</Card>
</main>
