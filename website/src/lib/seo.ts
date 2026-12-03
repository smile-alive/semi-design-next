import { docUrl, frameworks, getComponentCount, getDocs, isComponentPage, parseDocId, type Doc, type Framework, type Locale } from './docs';

// The names people search for; menus keep the shorter frameworkLabels
const seoLabels: Record<Framework, string> = { react: 'React', vue: 'Vue 3', solid: 'SolidJS', svelte: 'Svelte 5' };

// Only hosts covered by the fixtures of `pnpm test:hosts`
const metaFrameworks: Record<Framework, readonly string[]> = {
    react: ['Next.js', 'React Router'],
    vue: ['Nuxt'],
    solid: ['SolidStart'],
    svelte: ['SvelteKit'],
};

const stylingTools = ['Tailwind CSS', 'CSS Modules', 'Panda CSS', 'StyleX'];
const libraryName = (locale: Locale, label: string) => (locale === 'zh-CN' ? `${label} 组件库` : `${label} component library`);

async function introductionSeo(locale: Locale, framework: Framework) {
    const label = seoLabels[framework];
    const count = await getComponentCount(locale, framework);
    const hosts = metaFrameworks[framework];
    const keywords = [libraryName(locale, label), 'Semi Design', 'Semi Design Next', `Semi Design ${label}`, 'SSR', ...hosts, ...stylingTools];
    if (locale === 'zh-CN') {
        return {
            title: `${label} 组件库 - Semi Design Next`,
            keywords: [...keywords, `${label} UI 库`, '主题定制', '暗色模式'],
            description: `Semi Design Next 是 Semi Design 的社区 fork，提供 ${count} 个 ${label} 组件，支持 SSR 与 hydration，可用于 ${hosts.join('、')}，以 CSS 变量定制主题，可与 Tailwind CSS、CSS Modules、Panda CSS、StyleX 搭配。`,
        };
    }
    return {
        title: `${label} Component Library - Semi Design Next`,
        keywords: [...keywords, `${label} UI library`, 'theming', 'dark mode'],
        description: `${count} ${label} components in a community fork of Semi Design. SSR with ${hosts.join(' and ')}, CSS variable theming, works with Tailwind CSS, Panda CSS and StyleX.`,
    };
}

async function docSeo(doc: Doc, framework: Framework) {
    const { category, page, locale } = parseDocId(doc.id);
    if (category === 'start' && page === 'introduction') return introductionSeo(locale, framework);

    const label = seoLabels[framework];
    const { title, brief } = doc.data;
    // Each framework has its own URL for the same prose, so the framework name keeps titles and descriptions distinct.
    // Chinese readers also search components by English name, which the zh-CN title alone would miss
    const englishTitle = (await getDocs()).find((d) => d.id === `${category}/${page}/index.en-US`)?.data.title ?? title;
    const names = title.includes(englishTitle) ? [title] : [title, englishTitle];
    const name = names.join(' ');
    const component = isComponentPage(category, page);
    const keywords = [...names, ...names.map((item) => `${label} ${item}`), libraryName(locale, label), ...metaFrameworks[framework], 'Semi Design', 'Semi Design Next'];
    if (locale === 'zh-CN') {
        return {
            keywords,
            title: `${name} - ${label} ${component ? '组件' : '文档'} - Semi Design Next`,
            description: component ? `${label} ${englishTitle} 组件：${brief}` : `Semi Design Next ${label}：${brief}`,
        };
    }
    return {
        keywords,
        title: `${name} - ${label} ${component ? 'Component' : 'Docs'} - Semi Design Next`,
        description: component ? `${name} component for ${label}. ${brief}` : `Semi Design Next for ${label}: ${brief}`,
    };
}

// One @id on every page lets crawlers merge what they read into one entity
const libraryId = (site?: URL) => ({ '@id': new URL('/#library', site).href });

function breadcrumbList(items: { name: string; path: string }[], site?: URL) {
    return {
        '@type': 'BreadcrumbList',
        // Categories have no page of their own, and every item but the last needs a URL
        itemListElement: items.map(({ name, path }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: new URL(path, site).href })),
    };
}

export async function docSeoHead(doc: Doc, framework: Framework, site?: URL) {
    const { category, page, locale } = parseDocId(doc.id);
    const introduction = docUrl(locale, framework, 'start', 'introduction');
    const current = docUrl(locale, framework, category, page);
    const items = [
        { name: 'Semi Design Next', path: `/${locale}/` },
        { name: seoLabels[framework], path: introduction },
    ];
    if (current !== introduction) items.push({ name: doc.data.title, path: current });
    const seo = await docSeo(doc, framework);
    const article = {
        '@type': 'TechArticle',
        headline: seo.title,
        description: seo.description,
        url: new URL(current, site).href,
        inLanguage: locale,
        about: libraryId(site),
    };
    return {
        ...seo,
        jsonLd: { '@context': 'https://schema.org', '@graph': [article, breadcrumbList(items, site)] },
        // scripts/agent-docs.ts generates the en-US pages only
        markdown: locale === 'en-US' ? current.replace(/\/$/, '.md') : undefined,
    };
}

export function homeKeywords(locale: Locale) {
    const labels = Object.values(seoLabels);
    const topics = locale === 'zh-CN' ? ['主题定制', '暗色模式', '设计系统'] : ['theming', 'dark mode', 'design system'];
    return ['Semi Design', 'Semi Design Next', ...labels.map((label) => libraryName(locale, label)), 'SSR', ...Object.values(metaFrameworks).flat(), ...stylingTools, ...topics];
}

export function homeJsonLd(locale: Locale, description: string, site?: URL) {
    const website = {
        '@type': 'WebSite',
        name: 'Semi Design Next',
        // Google's fallback when it rejects `name`; without one it may borrow the name of pages.dev, Cloudflare
        alternateName: site?.hostname,
        // Google reads a site name only for the domain root, never for a subdirectory
        url: new URL('/', site).href,
        inLanguage: locale,
        description,
        about: libraryId(site),
    };
    const library = {
        '@type': 'SoftwareSourceCode',
        ...libraryId(site),
        name: 'Semi Design Next',
        description,
        url: new URL(`/${locale}/`, site).href,
        codeRepository: 'https://github.com/smile-alive/semi-design-next',
        license: 'https://opensource.org/license/mit',
        programmingLanguage: 'TypeScript',
        runtimePlatform: Object.values(seoLabels),
        isBasedOn: 'https://github.com/DouyinFE/semi-design',
        sameAs: frameworks.map((framework) => `https://www.npmjs.com/package/@fibrae/semi-ui-${framework}`),
    };
    return { '@context': 'https://schema.org', '@graph': [website, library] };
}
