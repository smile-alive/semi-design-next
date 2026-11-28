<script setup lang="ts">
    import { Button, Card } from '@fibrae/semi-ui-vue';
    import { onMounted } from 'vue';

    onMounted(() => {
        document.body.dataset.hydrated = '';
    });
</script>

<template>
    <main>
        <Button id="sx-control" type="primary" theme="solid">Control</Button>
        <Button id="sx-padding" type="primary" theme="solid" :class="$style.padding">Padding</Button>
        <Card id="sx-card" :classNames="{ body: $style.body }">Body</Card>
    </main>
</template>

<style module>
    .padding {
        padding: 0;
    }

    .body {
        padding: 0;
    }
</style>
