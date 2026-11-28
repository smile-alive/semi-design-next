import LangDemo from '../semi-lang';

export default async function Page({ searchParams }) {
    const { lang } = await searchParams;
    return <LangDemo lang={lang === 'zh' ? 'zh' : 'en'} />;
}
