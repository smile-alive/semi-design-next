<script lang="ts">
    import { onMount } from 'svelte';

    let { children } = $props();

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

{@render children()}
