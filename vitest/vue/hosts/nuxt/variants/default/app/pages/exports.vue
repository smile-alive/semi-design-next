<script setup lang="ts">
    // Kept off the home page: the namespace imports pull in every component, which would bury what the home page measures
    import { onMounted, ref } from 'vue';
    import * as ai from '@fibrae/semi-ai-vue';
    import * as ui from '@fibrae/semi-ui-vue';

    const count = Object.keys(ui).length + Object.keys(ai).length;
    const hydrated = ref(false);
    onMounted(() => {
        hydrated.value = true;
    });
</script>

<template>
    <main>
        <span v-if="hydrated" data-hydrated hidden />
        <p id="export-count">{{ count }}</p>
    </main>
</template>
