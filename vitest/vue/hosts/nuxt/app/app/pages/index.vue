<script setup lang="ts">
    import { computed, onMounted, ref } from 'vue';
    import { useRoute } from 'vue-router';
    import { IconHome } from '@fibrae/semi-icons-vue';
    import { Button, ConfigProvider, DatePicker, Form, FormCheckbox, FormInput, FormSelect, Input, Modal, Select, TabPane, Table, Tabs, Toast, Tooltip, TypographyText, TypographyTitle } from '@fibrae/semi-ui-vue';
    import { en_US, zh_CN } from '@fibrae/semi-ui-vue/locale';

    const route = useRoute();
    const lang = computed(() => (route.query.lang === 'zh' ? 'zh' : 'en'));
    const locale = computed(() => (lang.value === 'zh' ? zh_CN : en_US));

    const hydrated = ref(false);
    onMounted(() => {
        hydrated.value = true;
    });

    const inputValue = ref('probe-input-value');
    const selectValue = ref('b');
    const options = [
        { value: 'a', label: 'Option A' },
        { value: 'b', label: 'Option B' },
        { value: 'c', label: 'Option C' },
    ];
    const modalVisible = ref(false);
    const columns = [
        { title: 'Name', dataIndex: 'name' },
        { title: 'Age', dataIndex: 'age' },
    ];
    const data = [
        { key: '1', name: 'cell-alice', age: 31 },
        { key: '2', name: 'cell-bob', age: 32 },
        { key: '3', name: 'cell-carol', age: 33 },
    ];
    const date = new Date(2026, 9, 1);
</script>

<template>
    <ConfigProvider :locale="locale">
        <main>
            <span v-if="hydrated" data-hydrated hidden />
            <p>lang={{ lang }}</p>
            <TypographyTitle :heading="3">Probe title</TypographyTitle>
            <TypographyText>Probe text</TypographyText>
            <IconHome />
            <Button id="primary-button" type="primary" theme="solid">Primary button</Button>
            <Input v-model="inputValue" id="probe-input" />
            <Select v-model="selectValue" id="probe-select" :optionList="options" :style="{ width: '200px' }" />
            <Tooltip>
                <Button id="tooltip-trigger">Hover me</Button>
                <template #content>closed tooltip content</template>
            </Tooltip>
            <Tooltip :visible="true" trigger="custom">
                <Button id="tooltip-open-trigger">Always open</Button>
                <template #content>open tooltip content</template>
            </Tooltip>
            <Button id="open-modal" @click="modalVisible = true">Open modal</Button>
            <Modal v-model:visible="modalVisible" title="Probe modal">Probe modal body</Modal>
            <Table :columns="columns" :dataSource="data" :pagination="false" />
            <DatePicker :modelValue="date" />
            <Form>
                <FormInput field="name" label="Name" initValue="form-name" />
                <FormSelect field="role" label="Role" :optionList="options" />
                <FormCheckbox field="agree">Agree</FormCheckbox>
            </Form>
            <Tabs>
                <TabPane tab="Tab one" itemKey="1">Pane one</TabPane>
                <TabPane tab="Tab two" itemKey="2">Pane two</TabPane>
                <TabPane tab="Tab three" itemKey="3">Pane three</TabPane>
            </Tabs>
            <Button id="toast-button" @click="Toast.info('probe toast')">Toast</Button>
        </main>
    </ConfigProvider>
</template>
