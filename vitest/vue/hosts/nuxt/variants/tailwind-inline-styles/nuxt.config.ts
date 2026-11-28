import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
    compatibilityDate: '2026-10-01',
    devtools: { enabled: false },
    telemetry: false,
    modules: ['@fibrae/semi-nuxt'],
    css: ['~/assets/css/tailwind.css'],
    vite: { plugins: [tailwindcss()] },
    features: { inlineStyles: true },
});
