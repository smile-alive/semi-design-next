<script lang="ts">
    import { onMount } from 'svelte';
    import '../semi-my.css';

    let { children } = $props();

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

{@render children()}
