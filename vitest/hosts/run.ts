// Installs the packed Semi packages into real host apps (server-rendering frameworks and client-only bundlers) and
// checks dev and production the way a user would run them. Hosts are `vitest/<framework>/hosts/<host>/host.ts`; each
// variant's app is the host's `app/` folder with `variants/<variant>/` copied over it.
// Usage: pnpm test:hosts [host...] [--full] [--keep]. Run after `pnpm build`; needs the network or a warm pnpm store.
// --keep leaves the work directory in place after a passing run, to start a host app by hand.
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { type Browser, type BrowserContext, chromium } from 'playwright';
import { readJson } from '../../scripts/lib/json.ts';
import { consoleClean } from './checks.ts';
import { exec, killAll, serve } from './process.ts';
import { classify, LABELS, line, type Result, type Status, table } from './report.ts';
import type { BuildStep, Check, Host, HostPage, PageContext, ServerStep, Variant } from './types.ts';

// A node of a variant's check tree. It passes when `run` resolves, and its children then run on what `run` returned;
// when it fails, every node below it is skipped. So each check id is written once, and what a failure blocks is the
// tree's shape rather than bookkeeping.
interface Step<In, Out = unknown> {
    // Full check id, `<variant>/<step>[/<page>][/<check>]`
    id: string;
    // Where a failure's cause is; a step's checks share its log
    log: string;
    run(input: In): Promise<Out>;
    // Runs after the children, whether they passed or not
    close?(output: Out): Promise<void>;
    children?: Step<Out>[];
}

// What every host and variant of one invocation shares
interface Run {
    full: boolean;
    workDir: string;
    // Package name -> `file:` spec of its tarball
    tarballs: Record<string, string>;
    // Launched on the first page and closed when the run ends
    browser: () => Promise<Browser>;
    results: Result[];
    // `--keep` instructions, one per variant
    apps: string[];
}

// A variant's app and what its steps take from the run
interface App {
    dir: string;
    logDir: string;
    env: NodeJS.ProcessEnv;
    tarballs: Run['tarballs'];
    browser: Run['browser'];
}

type Target = ReturnType<typeof selectHosts>[number];

type Served = Awaited<ReturnType<typeof serve>>;
type OpenPage = PageContext & { context: BrowserContext };
type Recorder = (id: string, status: Status, detail?: string, log?: string) => void;

// The registry, the network or the pnpm store failed the install, not Semi
class EnvironmentError extends Error {}

const rootDir = path.resolve(import.meta.dirname, '../..');
const PAGE_TIMEOUT = 3 * 60_000;
const HYDRATION_TIMEOUT = 30_000;
const IDLE_TIMEOUT = 15_000;
const HYDRATION_WARNING = /hydrat|did not match|didn't match|server rendered|mismatch/i;

if (import.meta.main) await main();

async function main() {
    const { values: options, positionals: selected } = parseArgs({
        allowPositionals: true,
        options: {
            full: { type: 'boolean', default: false },
            keep: { type: 'boolean', default: false },
        },
    });
    // Load and validate every selected host before pack and install, so a broken host.ts fails in seconds
    const targets = [];
    for (const target of selectHosts(selected)) {
        targets.push(await loadHost(target));
    }
    const packages = publishablePackages();

    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'semi-hosts-'));
    process.on('exit', killAll);
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
        process.on(signal, () => {
            killAll();
            console.log(`\n${signal}: 临时目录保留在 ${workDir}`);
            process.exit(128 + os.constants.signals[signal]);
        });
    }

    let browser: Browser | undefined;
    const run: Run = {
        full: options.full,
        workDir,
        tarballs: pack(packages, workDir),
        browser: async () => (browser ??= await chromium.launch({ headless: true })),
        results: [],
        apps: [],
    };
    let crashed = false;
    try {
        for (const target of targets) {
            await runHost(run, target);
        }
    } catch (error) {
        // Keep what already ran visible: the summary below still prints and the work directory stays
        crashed = true;
        console.error(error);
    } finally {
        await browser?.close();
    }

    console.log(`\n${table(run.results)}`);
    const broken = run.results.filter(({ status }) => status === 'FAIL' || status === 'STALE' || status === 'ENV');
    if (broken.length > 0 || crashed) {
        console.log('\n未通过：');
        for (const result of broken) {
            console.log(`${LABELS[result.status]} ${result.host} ${result.id}: ${result.detail}${result.log ? `\n    日志 ${result.log}` : ''}`);
        }
        console.log(`\n临时目录保留在 ${workDir}`);
        process.exitCode = 1;
    } else if (options.keep) {
        console.log(`\n临时目录保留在 ${workDir}\n在 app 目录中把 node_modules/.bin 放进 PATH 后执行 dev 命令（{port} 换成空闲端口）：\n${run.apps.join('\n')}`);
    } else {
        execFileSync('trash', [workDir]);
    }
}

function selectHosts(selected: string[]) {
    const discovered = fs
        .globSync('vitest/*/hosts/*/host.ts', { cwd: rootDir })
        .toSorted()
        .map((file) => {
            const [, framework, , name] = file.split(path.sep);
            return { file, framework, name };
        });
    assert.ok(discovered.length > 0, 'no vitest/*/hosts/*/host.ts');
    const duplicates = discovered.filter((entry, index) => discovered.findIndex(({ name }) => name === entry.name) !== index);
    assert.deepEqual(duplicates, [], 'host names must be unique across frameworks');
    const unknown = selected.filter((name) => !discovered.some((entry) => entry.name === name));
    assert.deepEqual(unknown, [], `unknown hosts; known: ${discovered.map(({ name }) => name).join(', ')}`);
    return selected.length > 0 ? discovered.filter(({ name }) => selected.includes(name)) : discovered;
}

function publishablePackages() {
    const all = fs.globSync(['*/package.json', '*/*/package.json'], { cwd: path.join(rootDir, 'packages') }).map((file) => ({ dir: path.dirname(file), manifest: readJson<{ name: string; private?: boolean }>(path.join(rootDir, 'packages', file)) }));
    const hasDist = (dir: string) => fs.existsSync(path.join(rootDir, 'packages', dir, 'dist'));
    const unbuilt = all.filter(({ dir, manifest }) => !manifest.private && !hasDist(dir));
    assert.deepEqual(
        unbuilt.map(({ dir }) => dir),
        [],
        'packages without dist/; run pnpm build first'
    );
    // Private packages (the Solid ones, per X36) are not published yet but hosts install them; a private package without a
    // dist is bundled into the packages that use it
    return all.filter(({ dir, manifest }) => !manifest.private || hasDist(dir));
}

function pack(packages: ReturnType<typeof publishablePackages>, workDir: string) {
    const specs: Run['tarballs'] = {};
    for (const { dir, manifest } of packages) {
        const { filename } = JSON.parse(execFileSync('pnpm', ['pack', '--json', '--pack-destination', path.join(workDir, 'tarballs', dir)], { cwd: path.join(rootDir, 'packages', dir), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })) as { filename: string };
        specs[manifest.name] = `file:${filename}`;
    }
    return specs;
}

async function loadHost({ file, framework, name }: Target) {
    const host = (await import(pathToFileURL(path.join(rootDir, file)).href)).default as Host;
    const variantNames = host.variants.map((variant) => variant.name);
    assert.ok(variantNames.length > 0 && new Set(variantNames).size === variantNames.length, `${file}: variant names must be present and unique`);
    const hostDir = path.join(rootDir, path.dirname(file));
    assert.ok(fs.existsSync(path.join(hostDir, 'app')), `${file}: no app/ next to it`);
    const overlays = fs.existsSync(path.join(hostDir, 'variants')) ? fs.readdirSync(path.join(hostDir, 'variants')) : [];
    assert.deepEqual(
        overlays.filter((overlay) => !variantNames.includes(overlay)),
        [],
        `${file}: variants/ folders without a variant of that name`
    );
    return { framework, name, host, hostDir, variantNames };
}

async function runHost(run: Run, { framework, name, host, hostDir, variantNames }: Awaited<ReturnType<typeof loadHost>>) {
    const variants = run.full ? host.variants : host.variants.slice(0, 1);
    console.log(`\n${name} (${framework}): ${variants.map((variant) => variant.name).join(', ')}`);
    for (const variant of variants) {
        await runVariant(run, host, hostDir, name, variant);
    }

    const ran = new Set(variants.map((variant) => variant.name));
    for (const entry of host.expectedFailures) {
        const variant = entry.check.split('/')[0];
        if ((ran.has(variant) || !variantNames.includes(variant)) && !run.results.some((result) => result.host === name && result.id === entry.check)) {
            const stale: Result = { host: name, id: entry.check, status: 'STALE', detail: 'no such check', issue: entry.issue };
            run.results.push(stale);
            console.log(line(stale));
        }
    }
}

async function runVariant(run: Run, host: Host, hostDir: string, hostName: string, variant: Variant) {
    const variantDir = path.join(run.workDir, hostName, variant.name);
    const appDir = path.join(variantDir, 'app');
    const env = { ...process.env, ...variant.env, PATH: `${path.join(appDir, 'node_modules/.bin')}${path.delimiter}${process.env.PATH}` };
    const app: App = { dir: appDir, logDir: path.join(variantDir, 'logs'), env, tarballs: run.tarballs, browser: run.browser };
    fs.mkdirSync(app.logDir, { recursive: true });
    const envPrefix = Object.entries(variant.env ?? {}).map(([key, value]) => `${key}=${value} `);
    run.apps.push(`${hostName}/${variant.name}: ${app.dir}${variant.dev ? `\n    ${envPrefix.join('')}${variant.dev.command.join(' ')}` : ''}`);

    const tree = installStep(host, hostDir, hostName, variant, app);
    const ids = [tree.id, ...idsBelow(tree)];
    assert.equal(new Set(ids).size, ids.length, `${hostName}/${variant.name}: duplicate check ids: ${ids.filter((id, index) => ids.indexOf(id) !== index).join(', ')}`);

    const record: Recorder = (id, status, detail = '', log) => {
        // A step that failed before it started its command has no log yet
        const result = classify(
            { host: hostName, id, status, detail, log: log != null && fs.existsSync(log) ? log : undefined },
            host.expectedFailures.find(({ check }) => check === id)
        );
        run.results.push(result);
        console.log(line(result));
    };
    await execute(tree, undefined, record);
}

async function execute<In>(step: Step<In>, input: In, record: Recorder) {
    let output: unknown;
    try {
        output = await step.run(input);
    } catch (error) {
        record(step.id, error instanceof EnvironmentError ? 'ENV' : 'FAIL', summary(error), step.log);
        for (const id of idsBelow(step)) {
            record(id, 'SKIP', `blocked by ${step.id}`);
        }
        return;
    }
    record(step.id, 'PASS', '', step.log);
    try {
        for (const child of step.children ?? []) {
            await execute(child, output, record);
        }
    } finally {
        await step.close?.(output);
    }
}

function idsBelow(step: Step<never>): string[] {
    return (step.children ?? []).flatMap((child) => [child.id, ...idsBelow(child)]);
}

// install -> dev -> pages -> page checks, and install -> build -> build checks, prod; without a build, prod hangs off install
function installStep(host: Host, hostDir: string, hostName: string, variant: Variant, app: App): Step<undefined> {
    const prod = variant.prod && serverStep(variant.name, 'prod', variant.prod, app);
    const build = variant.build && buildStep(variant.name, variant.build, app, prod);
    const log = path.join(app.logDir, 'install.log');
    return {
        id: `${variant.name}/install`,
        log,
        run: () => install(host, hostDir, hostName, variant, app, log),
        children: [variant.dev && serverStep(variant.name, 'dev', variant.dev, app), build ?? prod].filter((step) => step != null),
    };
}

function serverStep(variantName: string, stepName: 'dev' | 'prod', step: ServerStep, app: App): Step<undefined, Served> {
    const id = `${variantName}/${stepName}`;
    const log = path.join(app.logDir, `${stepName}.log`);
    const pages = step.pages.map((page) => pageStep(`${id}/${page.name}`, page, stepName === 'dev', log, app.browser));
    const checks = (step.checks ?? []).map((check) => checkStep(id, check, log, ({ baseUrl }: Served) => ({ appDir: app.dir, baseUrl })));
    return {
        id,
        log,
        run: () => serve(step, app.dir, app.env, log),
        close: (served) => served.close(),
        children: [...pages, ...checks],
    };
}

function pageStep(id: string, page: HostPage, reload: boolean, log: string, browser: App['browser']): Step<Served, OpenPage> {
    return {
        id,
        log,
        run: ({ baseUrl }) => openPage(browser, `${baseUrl}${page.path}`, page.ready, reload),
        close: ({ context }) => context.close(),
        children: [...page.checks, consoleClean].map((check) => checkStep(id, check, log, (opened: OpenPage) => opened)),
    };
}

function buildStep(variantName: string, build: BuildStep, app: App, prod: Step<undefined> | undefined): Step<undefined> {
    const id = `${variantName}/build`;
    const log = path.join(app.logDir, 'build.log');
    const checks = (build.checks ?? []).map((check) => checkStep(id, check, log, () => ({ appDir: app.dir })));
    return {
        id,
        log,
        run: () => exec(build.command, app.dir, app.env, log),
        children: prod ? [...checks, prod] : checks,
    };
}

// A host check under its step, given the context it takes from the step's output
function checkStep<In, Context>(parentId: string, check: Check<Context>, log: string, context: (input: In) => Context): Step<In> {
    return { id: `${parentId}/${check.name}`, log, run: (input) => check.run(context(input)) };
}

async function install(host: Host, hostDir: string, hostName: string, variant: Variant, app: App, log: string) {
    const { tarballs } = app;
    const deps = { ...host.deps, ...variant.deps };
    const missing = Object.keys(deps).filter((dep) => dep.startsWith('@fibrae/') && tarballs[dep] == null);
    // The package under test is absent from the packed set: a product failure, not the environment's
    if (missing.length > 0) {
        throw new Error(`not in the packed packages: ${missing.join(', ')}`);
    }
    fs.cpSync(path.join(hostDir, 'app'), app.dir, { recursive: true });
    const overlay = path.join(hostDir, 'variants', variant.name);
    if (fs.existsSync(overlay)) {
        fs.cpSync(overlay, app.dir, { recursive: true });
    }
    const dependencies = Object.fromEntries(Object.entries(deps).map(([dep, version]) => [dep, tarballs[dep] ?? version]));
    write(path.join(app.dir, 'package.json'), JSON.stringify({ name: `semi-host-${hostName}`, private: true, type: 'module', dependencies }, null, 4));
    const allowBuilds = { esbuild: true, '@parcel/watcher': false, ...host.allowBuilds };
    // Block style, not JSON: pnpm appends minimumReleaseAgeExclude to this file when a dependency is too fresh, and it
    // cannot edit a flow collection in place
    write(
        path.join(app.dir, 'pnpm-workspace.yaml'),
        [
            // The tarballs depend on each other by version; point those ranges at the local tarballs too
            'overrides:',
            ...Object.entries(tarballs).map(([dep, spec]) => `  '${dep}': '${spec}'`),
            'allowBuilds:',
            ...Object.entries(allowBuilds).map(([dep, allowed]) => `  '${dep}': ${allowed}`),
            '',
        ].join('\n')
    );
    try {
        await exec(['pnpm', 'install', '--prefer-offline'], app.dir, app.env, log);
    } catch (error) {
        // Semi packages are checked above, so what is left is the registry, the network or the store. shortcut: a pinned
        // third-party version the registry lacks lands here too; split it out if hosts start hitting that
        throw new EnvironmentError(summary(error), { cause: error });
    }
}

// Throws unless the page answers, loads and hydrates; the caller closes the returned context
async function openPage(browser: App['browser'], url: string, ready: string, reload: boolean): Promise<OpenPage> {
    const context = await (await browser()).newContext();
    try {
        const problems: string[] = [];
        const page = await context.newPage();
        page.on('console', (message) => {
            if (message.type() === 'error' || HYDRATION_WARNING.test(message.text())) {
                problems.push(`[${message.type()}] ${message.text().slice(0, 400)}`);
            }
        });
        page.on('pageerror', (error) => problems.push(`[pageerror] ${error.message.slice(0, 400)}`));
        const response = await fetch(url, { signal: AbortSignal.timeout(PAGE_TIMEOUT) });
        const html = await response.text();
        assert.ok(response.ok, `HTTP ${response.status}`);
        // Not networkidle: a worker loaded from a blob: URL stays an open request, so the network never idles
        await page.goto(url, { waitUntil: 'load', timeout: PAGE_TIMEOUT });
        if (reload) {
            // shortcut: a dev bundler's dependency optimizer may reload the page on the first visit, so dev pages are
            // checked on a reload; drop it once a host's dev server stops discovering deps at runtime. Wait for the
            // network first so the optimizer has seen the page's imports, but only briefly: blob: workers keep it from
            // ever idling
            await page.waitForLoadState('networkidle', { timeout: IDLE_TIMEOUT }).catch((): void => undefined);
            problems.length = 0;
            await page.reload({ waitUntil: 'load', timeout: PAGE_TIMEOUT });
        }
        await page
            .locator(ready)
            .waitFor({ state: 'attached', timeout: HYDRATION_TIMEOUT })
            .catch(() => assert.fail(`no ${ready} after ${HYDRATION_TIMEOUT / 1000}s, the page did not hydrate${problems.length > 0 ? `: ${problems.join('; ')}` : ''}`));
        return { url, html, page, problems, context };
    } catch (error) {
        await context.close();
        throw error;
    }
}

function write(file: string, content: string) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
}

function summary(error: unknown) {
    return (error instanceof Error ? error.message : String(error)).replaceAll(/\s+/g, ' ').slice(0, 600);
}
