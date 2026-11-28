<script setup lang="ts">
    import { Button, Card } from '@fibrae/semi-ui-vue';
    import { css } from '../styled-system/css';
    import { onMounted } from 'vue';

    onMounted(() => {
        document.body.dataset.hydrated = '';
    });
</script>

<template>
    <main>
        <Button id="sx-control" type="primary" theme="solid">Control</Button>
        <Button id="sx-padding" type="primary" theme="solid" :class="css({ padding: '0' })">Padding</Button>
        <Card id="sx-card" :classNames="{ body: css({ padding: '0' }) }">Body</Card>
    </main>
</template>
