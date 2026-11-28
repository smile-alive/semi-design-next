<script setup lang="ts">
    import { onMounted, ref } from 'vue';
    import { Button } from '@fibrae/semi-ui-vue';

    const hydrated = ref(false);
    onMounted(() => {
        hydrated.value = true;
    });
</script>

<template>
    <main>
        <span v-if="hydrated" data-hydrated hidden />
        <Button id="tw-padding" class="p-0" type="primary" theme="solid">Tailwind padding</Button>
        <div id="tw-alpha" class="bg-semi-color-primary/50">Tailwind alpha</div>
        <div theme-mode="dark">
            <div id="tw-dark" class="bg-white dark:bg-black">Tailwind dark</div>
        </div>
    </main>
</template>
