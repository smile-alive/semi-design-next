export default defineNuxtConfig({
    compatibilityDate: '2026-10-01',
    devtools: { enabled: false },
    telemetry: false,
    modules: ['@fibrae/semi-nuxt'],
    experimental: { viteEnvironmentApi: true },
});
