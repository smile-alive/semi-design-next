import type { Framework } from './frameworks';

// The served URL of a page ends with a slash: Cloudflare Pages answers the slashless form with a 308. Files keep theirs
export function pageHref(href: string) {
    return href.replace(/^\/(?:zh-CN|en-US)(?:\/[^?#.]*)?(?=[?#]|$)/, (path) => (path.endsWith('/') ? path : `${path}/`));
}

export function frameworkHref(href: string | undefined, framework: Framework, available: readonly string[]) {
    if (!href) return href;
    const page = pageHref(href);
    const match = /^(\/(?:zh-CN|en-US)\/)react(\/[^/#?]+\/[^/#?]+\/)(.*)$/.exec(page);
    if (!match) return page;
    const target = `${match[1]}${framework}${match[2]}`;
    return available.includes(target) ? `${target}${match[3]}` : page;
}
