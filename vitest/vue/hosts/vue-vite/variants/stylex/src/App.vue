<script setup lang="ts">
    import { Button, Card } from '@fibrae/semi-ui-vue';
    import * as stylex from '@stylexjs/stylex';
    import { styles } from './styles';
    import { onMounted } from 'vue';

    onMounted(() => {
        document.body.dataset.hydrated = '';
    });
</script>

<template>
    <main>
        <Button id="sx-control" type="primary" theme="solid">Control</Button>
        <Button id="sx-padding" type="primary" theme="solid" v-bind="stylex.attrs(styles.padding)">Padding</Button>
        <Card id="sx-card" :classNames="{ body: stylex.attrs(styles.body).class }">Body</Card>
    </main>
</template>
