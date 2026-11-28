import { useState } from 'react';
import { Button, ConfigProvider, DatePicker, Form, FormCheckbox, FormInput, FormSelect, Input, Modal, Select, Table, TabPane, Tabs, Toast, Tooltip, Typography, type ConfigProviderProps } from '@fibrae/semi-ui-react';
import { IconHome } from '@fibrae/semi-icons-react';

const columns = [
    { title: 'Name', dataIndex: 'name' },
    { title: 'Age', dataIndex: 'age' },
];
const data = [
    { key: '1', name: 'CellAlice', age: 31 },
    { key: '2', name: 'CellBob', age: 42 },
    { key: '3', name: 'CellCarol', age: 27 },
];
const options = [
    { value: 'a', label: 'OptA' },
    { value: 'b', label: 'OptB' },
    { value: 'c', label: 'OptC' },
];

export function SemiPage({ locale }: { locale: ConfigProviderProps['locale'] }) {
    const [text, setText] = useState('InputValueProbe');
    const [modal, setModal] = useState(false);
    return (
        <ConfigProvider locale={locale}>
            <Typography.Title heading={3}>ProbeTitle</Typography.Title>
            <Typography.Text>ProbeText</Typography.Text>
            <IconHome id="icon-home" />
            <div>
                <Button id="btn-primary" type="primary" theme="solid">
                    Primary
                </Button>
                <Button id="btn-toast" onClick={() => Toast.info('ToastShown')}>
                    Toast
                </Button>
                <Button id="btn-modal" onClick={() => setModal(true)}>
                    Open Modal
                </Button>
            </div>
            <Input id="input-probe" value={text} onChange={setText} style={{ width: 240 }} />
            <Select id="select-probe" defaultValue="b" optionList={options} style={{ width: 200 }} />
            <Tooltip content="TooltipHover">
                <span id="tooltip-trigger">hover me</span>
            </Tooltip>
            <Tooltip content="TooltipOpenByDefault" visible trigger="custom">
                <span id="tooltip-open">always</span>
            </Tooltip>
            <Modal title="ModalTitle" visible={modal} onCancel={() => setModal(false)} onOk={() => setModal(false)}>
                ModalBody
            </Modal>
            <Table columns={columns} dataSource={data} pagination={false} />
            <DatePicker defaultValue={new Date(2026, 9, 1)} />
            <Form initValues={{ name: 'FormName', fruit: 'a', agree: true }}>
                <FormInput field="name" label="Name" />
                <FormSelect field="fruit" label="Fruit" optionList={options} style={{ width: 200 }} />
                <FormCheckbox field="agree">Agree</FormCheckbox>
            </Form>
            <Tabs>
                <TabPane tab="Tab1" itemKey="1">
                    Pane1
                </TabPane>
                <TabPane tab="Tab2" itemKey="2">
                    Pane2
                </TabPane>
                <TabPane tab="Tab3" itemKey="3">
                    Pane3
                </TabPane>
            </Tabs>
        </ConfigProvider>
    );
}
