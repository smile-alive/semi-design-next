import { en_US, zh_CN } from '@fibrae/semi-ui-react/locale';
import { useLoaderData } from 'react-router';
import { SemiPage } from '../semi-page';

export function loader({ request }: { request: Request }) {
    return { lang: new URL(request.url).searchParams.get('lang') === 'zh' ? 'zh' : 'en' };
}

export default function Lang() {
    const { lang } = useLoaderData<typeof loader>();
    return (
        <div data-lang={lang}>
            <SemiPage locale={lang === 'zh' ? zh_CN : en_US} />
        </div>
    );
}
