import { useSearchParams } from '@solidjs/router';
import { Button, ConfigProvider, DatePicker, Form, FormCheckbox, FormInput, FormSelect, Input, Pagination, Table, TabPane, Tabs, Typography } from '@fibrae/semi-ui-solid';
import { en_US, zh_CN } from '@fibrae/semi-ui-solid/locale';

const columns = [
    { title: 'Name', dataIndex: 'name' },
    { title: 'Age', dataIndex: 'age' },
];
const data = [
    { key: '1', name: 'CellAlice', age: 31 },
    { key: '2', name: 'CellBob', age: 42 },
    { key: '3', name: 'CellCarol', age: 27 },
];

export default function Home() {
    const [params] = useSearchParams();
    const locale = () => (params.lang === 'zh' ? zh_CN : en_US);
    return (
        <ConfigProvider locale={locale()}>
            <main>
                <Typography.Title heading={3}>SemiTitle</Typography.Title>
                <Typography.Text>SemiText</Typography.Text>
                <Button id="btn-primary" theme="solid" type="primary">
                    Primary
                </Button>
                <Input value="InputValueABC" />
                <Table columns={columns} dataSource={data} pagination={false} />
                <Table columns={columns} dataSource={[]} pagination={false} />
                <DatePicker value={new Date(2026, 9, 1)} />
                <Form>
                    <FormInput field="name" label="Name" initValue="FormName" />
                    <FormSelect field="role" label="Role" initValue="admin">
                        <FormSelect.Option value="admin">Admin</FormSelect.Option>
                        <FormSelect.Option value="user">User</FormSelect.Option>
                    </FormSelect>
                    <FormCheckbox field="agree">Agree</FormCheckbox>
                </Form>
                <Tabs>
                    <TabPane tab="Tab1" itemKey="1">
                        Pane1
                    </TabPane>
                    <TabPane tab="Tab2" itemKey="2">
                        Pane2
                    </TabPane>
                </Tabs>
                <Pagination total={30} />
            </main>
        </ConfigProvider>
    );
}
