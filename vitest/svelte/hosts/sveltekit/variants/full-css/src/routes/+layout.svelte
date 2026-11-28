<script lang="ts">
    import { onMount } from 'svelte';
    import '@fibrae/semi-ui-svelte/styles.css';

    let { children } = $props();

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

{@render children()}
