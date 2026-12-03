import path from 'node:path';
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import solid from '@astrojs/solid-js';
import svelte from '@astrojs/svelte';
import vue from '@astrojs/vue';
import { once } from 'es-toolkit';
import { warningFilter } from '../lint/svelte/compiler-warnings.ts';
import { semiCssLayer, semiInlineJsonWorker, semiScssOptions, semiSourceAliases } from '../vite.semi.ts';
import agentDocs from './plugins/agent-docs.ts';
import frameworkMdx from './plugins/framework-mdx.ts';
import rehypeAnchorIds from './plugins/rehype-anchor-ids.ts';
import rehypeTableContainer from './plugins/rehype-table-container.ts';
import remarkDemo from './plugins/remark-demo.ts';
import { pageDates } from './scripts/lib/last-modified.ts';
import { defaultLocale, locales } from './src/i18n/locales.ts';
import { frameworks } from './src/lib/frameworks.ts';
import { shikiThemes } from './src/lib/shiki.ts';

// Two JSX integrations split files by the repo's naming rule: the Solid packages (aliased to source) and *.solid.tsx demos
const solidFiles = [/\/packages\/semi-[a-z-]+-solid\//, /\.solid\.tsx$/];
// src/pages/index.astro and [locale]/[framework]/index.astro only redirect
const redirectPage = new RegExp(`^/(?:[^/]+/(?:${frameworks.join('|')})/)?$`);
// Only the sitemap reads it, so dev and astro check, which also load this file, do not run git
const lastModified = once(pageDates);

export default defineConfig({
    site: 'https://semi-design-next.pages.dev',
    devToolbar: {
        enabled: false,
    },
    // Pages live under src/pages/[locale]/, so every locale is prefixed; components read Astro.currentLocale
    i18n: {
        locales: [...locales],
        defaultLocale,
        routing: { prefixDefaultLocale: true },
    },
    // The default satteri processor skips remark plugins; MDX shares this one.
    markdown: {
        // Docs show values like "primary" verbatim, so SmartyPants is off.
        processor: unified({
            remarkPlugins: [remarkDemo],
            rehypePlugins: [rehypeAnchorIds, rehypeTableContainer],
            smartypants: false,
        }),
        shikiConfig: { themes: shikiThemes, defaultColor: false },
    },
    // Compiling demos and semi-ui-react source (via semiSourceAliases) matches what consumers get with the compiler on.
    // exclude feeds compiler and Fast Refresh alike: Vue and Solid package .tsx also resolve to source; neither handles their JSX.
    // Svelte package .ts resolve to source too, and the compiler would rewrite their `use*` functions into React hooks.
    integrations: [
        react({ compiler: true, exclude: [/\/packages\/semi-(ui|ai|icons)-(vue|svelte)\//, ...solidFiles] }),
        vue({ appEntrypoint: '/src/lib/vue.app.ts' }),
        solid({ include: solidFiles }),
        // The root svelte.config.js is out of reach from website/, so its warning filter is passed here
        svelte({ configFile: false, compilerOptions: { warningFilter } }),
        mdx(),
        agentDocs(),
        sitemap({
            filter: (page) => !redirectPage.test(new URL(page).pathname),
            // /<locale>/<framework>/<category>/<page>/; the home pages have no content folder
            serialize: (item) => ({ ...item, lastmod: lastModified().get(new URL(item.url).pathname.split('/').slice(3, 5).join('/')) }),
        }),
    ],
    vite: {
        plugins: [frameworkMdx(), semiInlineJsonWorker],
        build: {
            // Every page's sidebar emits 101 doc icons; inlining them as data URIs adds ~140 KB per page.
            assetsInlineLimit: (file) => (file.includes('/doc-icons/') ? false : undefined),
            rolldownOptions: {
                // lottie-web evaluates After Effects expressions with a direct eval; only its own build can remove that
                onLog(level, log, defaultHandler) {
                    if (log.code === 'EVAL' && log.id?.includes('/lottie-web/')) return;
                    // Both packages have a bare '' statement at module level; it is not a real directive, so losing it changes nothing
                    if (log.code === 'MODULE_LEVEL_DIRECTIVE' && /\/(@mdx-js\/mdx|hast-util-to-estree)\//.test(log.id ?? '')) return;
                    defaultHandler(level, log);
                },
            },
        },
        optimizeDeps: {
            // Astro only scans src/ but demos live in content/. Deps found late trigger a mid-session re-bundle,
            // already-loaded modules return 504 and client-side navigation breaks.
            entries: ['content/**/*.{tsx,vue,svelte,mdx}'],
            // The scan cannot see the router modules imported by ClientRouter's script inside the astro package.
            // vite-plugin-solid makes the scan keep JSX as-is, so it never sees the runtime import that Vue JSX compiles to
            // (the React plugin adds its own runtime to include).
            include: ['astro/virtual-modules/transitions-*.js', 'vue/jsx-dev-runtime'],
        },
        resolve: {
            alias: [
                {
                    find: '#/',
                    replacement: path.join(import.meta.dirname, 'src/'),
                },
                {
                    find: '#packages/',
                    replacement: path.join(import.meta.dirname, '../packages/'),
                },
                ...semiSourceAliases,
            ],
        },
        css: { preprocessorOptions: { scss: semiScssOptions }, postcss: { plugins: [semiCssLayer] } },
    },
});
