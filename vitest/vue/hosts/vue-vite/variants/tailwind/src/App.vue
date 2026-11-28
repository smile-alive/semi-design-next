<script setup lang="ts">
    import { Button } from '@fibrae/semi-ui-vue';
    import { onMounted } from 'vue';

    onMounted(() => {
        document.body.dataset.hydrated = '';
    });
</script>

<template>
    <main>
        <Button id="tw-padding" type="primary" theme="solid" class="p-0">Padding</Button>
        <div id="tw-alpha" class="bg-semi-color-primary/50">Alpha</div>
        <div theme-mode="dark">
            <div id="tw-dark" class="bg-white dark:bg-black">Dark</div>
        </div>
    </main>
</template>
