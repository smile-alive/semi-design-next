import { useState } from 'react';
import { Button, Checkbox, ConfigProvider, DatePicker, Form, FormCheckbox, FormInput, FormSelect, Input, Modal, Select, Table, Tabs, Toast, Tooltip, Typography } from '@fibrae/semi-ui-react';
import { en_US } from '@fibrae/semi-ui-react/locale';
import { IconHome } from '@fibrae/semi-icons-react';

const options = [
    { value: 'a', label: 'Option A' },
    { value: 'b', label: 'Option B' },
    { value: 'c', label: 'Option C' },
];

const columns = [
    { title: 'Name', dataIndex: 'name' },
    { title: 'Age', dataIndex: 'age' },
];

const data = [
    { key: '1', name: 'Alice-cell', age: 31 },
    { key: '2', name: 'Bob-cell', age: 32 },
    { key: '3', name: 'Carol-cell', age: 33 },
];

export default function Home() {
    const [modal, setModal] = useState(false);
    return (
        <ConfigProvider locale={en_US}>
            <main style={{ padding: 24 }}>
                <Typography.Title heading={3}>Semi probe</Typography.Title>
                <Typography.Text>Typography text</Typography.Text>
                <IconHome id="icon-home" />
                <div>
                    <Button id="primary-button" type="primary" theme="solid">
                        Primary button
                    </Button>
                    <Button id="toast-button" onClick={() => Toast.info('toast-content')}>
                        Toast
                    </Button>
                    <Button id="modal-button" onClick={() => setModal(true)}>
                        Open modal
                    </Button>
                </div>
                <Input id="probe-input" value="input-value-ssr" onChange={() => {}} />
                <Select id="probe-select" value="b" optionList={options} style={{ width: 200 }} />
                <Tooltip content="tooltip-closed-content">
                    <Button id="tooltip-trigger">Hover me</Button>
                </Tooltip>
                <Tooltip content="tooltip-open-content" visible trigger="custom">
                    <Button>Always open</Button>
                </Tooltip>
                <Modal title="Modal title" visible={modal} onCancel={() => setModal(false)} onOk={() => setModal(false)}>
                    modal-body-content
                </Modal>
                <Table columns={columns} dataSource={data} pagination={false} />
                <DatePicker value={new Date(2026, 9, 1)} />
                <Form>
                    <FormInput field="name" label="Name" initValue="form-name" />
                    <FormSelect field="pick" label="Pick" optionList={options} style={{ width: 200 }} />
                    <FormCheckbox field="agree">Agree</FormCheckbox>
                </Form>
                <Checkbox>Standalone checkbox</Checkbox>
                <Tabs
                    tabList={[
                        { tab: 'Tab one', itemKey: '1' },
                        { tab: 'Tab two', itemKey: '2' },
                        { tab: 'Tab three', itemKey: '3' },
                    ]}
                />
            </main>
        </ConfigProvider>
    );
}
