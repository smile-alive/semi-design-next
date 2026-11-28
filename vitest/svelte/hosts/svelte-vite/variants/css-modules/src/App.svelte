<script lang="ts">
    import { onMount } from 'svelte';
    import { Button, Card } from '@fibrae/semi-ui-svelte';
    import styles from './app.module.css';

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

<main>
    <Button id="sx-control" theme="solid" type="primary">Control</Button>
    <Button id="sx-padding" class={styles.padding} theme="solid" type="primary">Padding</Button>
    <Card id="sx-card" classNames={{ body: styles.body }}>Body</Card>
</main>
