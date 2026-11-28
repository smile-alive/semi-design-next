<script lang="ts">
    import { onMount } from 'svelte';
    import '../semi-layer.css';
    import '../tailwind.css';

    let { children } = $props();

    onMount(() => document.body.setAttribute('data-hydrated', ''));
</script>

{@render children()}
