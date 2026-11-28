import type { GetServerSideProps } from 'next';
import { Button, ConfigProvider, DatePicker, Modal, Select, Tooltip } from '@fibrae/semi-ui-react';
import { en_US, zh_CN } from '@fibrae/semi-ui-react/locale';

type Props = { lang: 'en' | 'zh' };

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => ({
    props: { lang: query.lang === 'zh' ? 'zh' : 'en' },
});

export default function Lang({ lang }: Props) {
    return (
        <ConfigProvider locale={lang === 'zh' ? zh_CN : en_US}>
            <p id="req-lang">req:{lang}</p>
            <DatePicker />
            <Select id="lang-select" optionList={[{ value: 'x', label: 'X' }]} style={{ width: 200 }} />
            <Tooltip content="lang-tip">
                <Button>tip</Button>
            </Tooltip>
            <Modal visible={false} title="t" />
        </ConfigProvider>
    );
}
