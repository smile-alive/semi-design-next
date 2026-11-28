'use client';

import { Button, DatePicker, Form, FormCheckbox, FormInput, FormSelect, Input, Modal, Select, Table, TabPane, Tabs, Toast, Tooltip, Typography } from '@fibrae/semi-ui-react';
import { IconHome } from '@fibrae/semi-icons-react';
import { useState } from 'react';
import Hydrated from './hydrated';

const columns = [
    { title: 'Name', dataIndex: 'name' },
    { title: 'Age', dataIndex: 'age' },
];
const rows = [
    { key: '1', name: 'CellAlice', age: 31 },
    { key: '2', name: 'CellBob', age: 42 },
    { key: '3', name: 'CellCarol', age: 27 },
];
const options = [
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Cherry', value: 'cherry' },
];

export default function Demo() {
    const [modal, setModal] = useState(false);
    return (
        <div>
            <Typography.Title heading={3}>Semi Probe Title</Typography.Title>
            <Typography.Text>Semi probe text</Typography.Text>
            <IconHome id="probe-icon" />
            <Button id="probe-button" theme="solid" type="primary">
                Primary
            </Button>
            <Input id="probe-input" value="input-value-xyz" onChange={() => {}} />
            <Select id="probe-select" value="banana" optionList={options} style={{ width: 200 }} />
            <Tooltip content="closed tooltip content">
                <Button id="probe-tooltip-trigger">Hover me</Button>
            </Tooltip>
            <Tooltip content="always open tooltip" trigger="custom" visible>
                <span id="probe-tooltip-open">Open tooltip anchor</span>
            </Tooltip>
            <Button id="probe-modal-open" onClick={() => setModal(true)}>
                Open modal
            </Button>
            <Modal title="Probe modal" visible={modal} onCancel={() => setModal(false)} onOk={() => setModal(false)}>
                Probe modal body
            </Modal>
            <Button id="probe-toast" onClick={() => Toast.info('probe toast message')}>
                Toast
            </Button>
            <Table id="probe-table" columns={columns} dataSource={rows} pagination={false} />
            <Table id="probe-empty-table" columns={columns} dataSource={[]} pagination={false} />
            <DatePicker id="probe-date" value={new Date(2026, 9, 1)} />
            <Form id="probe-form" initValues={{ name: 'form-name', fruit: 'apple', agree: true }}>
                <FormInput field="name" label="Name" />
                <FormSelect field="fruit" label="Fruit" optionList={options} style={{ width: 200 }} />
                <FormCheckbox field="agree">Agree</FormCheckbox>
            </Form>
            <Tabs id="probe-tabs">
                <TabPane tab="TabOne" itemKey="1">
                    Panel one
                </TabPane>
                <TabPane tab="TabTwo" itemKey="2">
                    Panel two
                </TabPane>
                <TabPane tab="TabThree" itemKey="3">
                    Panel three
                </TabPane>
            </Tabs>
            <Hydrated />
        </div>
    );
}
