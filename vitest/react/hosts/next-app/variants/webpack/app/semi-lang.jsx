'use client';

import { ConfigProvider, DatePicker, Table } from '@fibrae/semi-ui-react';
import { en_US, zh_CN } from '@fibrae/semi-ui-react/locale';
import Hydrated from './hydrated';

const columns = [{ title: 'Name', dataIndex: 'name' }];

export default function LangDemo({ lang }) {
    return (
        <ConfigProvider locale={lang === 'zh' ? zh_CN : en_US}>
            <main data-lang={lang}>
                <Table columns={columns} dataSource={[]} pagination={false} />
                <DatePicker />
                <Hydrated />
            </main>
        </ConfigProvider>
    );
}
