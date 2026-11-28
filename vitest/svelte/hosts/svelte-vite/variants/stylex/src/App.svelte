<script lang="ts">
    import { onMount } from 'svelte';
    import { Button, Card } from '@fibrae/semi-ui-svelte';
    import * as stylex from '@stylexjs/stylex';

    const styles = stylex.create({
        padding: { padding: 0 },
        body: { padding: 0 },
    });

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

<main>
    <Button id="sx-control" theme="solid" type="primary">Control</Button>
    <Button id="sx-padding" {...stylex.attrs(styles.padding)} theme="solid" type="primary">Padding</Button>
    <Card id="sx-card" classNames={{ body: stylex.attrs(styles.body).class }}>Body</Card>
</main>
