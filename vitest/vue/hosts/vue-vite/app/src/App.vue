<script setup lang="ts">
    import { ref } from 'vue';
    import { Button, Modal } from '@fibrae/semi-ui-vue';
    import { onMounted } from 'vue';

    onMounted(() => {
        document.body.dataset.hydrated = '';
    });

    const visible = ref(false);
</script>

<template>
    <main>
        <Button id="primary-button" type="primary" theme="solid">Primary button</Button>
        <Button id="open-modal" @click="visible = true">Open modal</Button>
        <Modal v-model:visible="visible" title="Host modal">Host modal body</Modal>
    </main>
</template>
