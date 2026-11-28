// Reports what VS Code's TypeScript server shows for TS files: the workspace tsserver (js/ts.tsdk.path) with the Vue
// and Svelte extensions' plugins, opening each file on its own the way the editor does. Unlike `pnpm typecheck`, it
// catches files no tsconfig lists as a root: tsc checks those only through an importer, the editor puts them in an
// inferred project with default options.
// Usage: node scripts/tsserver-check.ts [--all | file...]; no argument checks files changed since the merge base with
// release plus uncommitted and untracked ones.
// Output: one line per error and per use of a `@deprecated` API with the owning tsconfig, files left in an inferred
// project, then a summary; exit code 1 on any error or deprecated use. Run `pnpm build` first: package tsconfigs read
// semi-foundation's dist.
import { fork } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type ts from 'typescript';
import { changedFiles, gitFiles } from './lib/git-files.ts';
import { root } from './lib/paths.ts';
import { progress } from './lib/progress.ts';

const TS_FILE = /\.(?:[cm]?ts|tsx)$/;

type Diagnostic = ts.server.protocol.Diagnostic;
type Response = ts.server.protocol.Response;

// Deprecated APIs kept on purpose: file -> API name as tsserver quotes it -> why. List only uses that are reported.
const deprecatedExemptions: Record<string, Record<string, string>> = {
    // Both are opened by code that holds no event object (Tooltip's trigger="custom", Solid's `enabled` accessor), and
    // window.event is the only way to tell the press still being dispatched from the next one; it is legacy but kept by
    // the DOM standard and every supported browser.
    'packages/shared/semi-foundation/src/components/tooltip/foundation.ts': { event: 'window.event marks the opening press' },
    'packages/semi-ui-solid/src/primitives/use-click-outside.ts': { event: 'window.event marks the enabling press' },
};

// the extensions bundle the plugins; without them every .vue and .svelte import is reported as missing
function extensionDir(id: string) {
    const dir = path.join(os.homedir(), '.vscode/extensions');
    const found = fs.globSync(`${id}-*`, { cwd: dir }).toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (!found.length) throw new Error(`VS Code extension ${id} not found in ${dir}; install it so its tsserver plugin can load`);
    return path.join(dir, found.at(-1)!);
}

async function main() {
    const {
        values: { all },
        positionals,
    } = parseArgs({ options: { all: { type: 'boolean', default: false } }, allowPositionals: true });
    if (all && positionals.length) throw new Error('Pass either --all or files, not both');
    const files = (all ? gitFiles() : positionals.length ? positionals : changedFiles().files).filter((file) => TS_FILE.test(file) && !file.endsWith('.d.ts')).map((file) => path.resolve(root, file));
    if (!files.length) {
        console.log('No TS files to check');
        return;
    }

    const probes = [extensionDir('vue.volar'), extensionDir('svelte.svelte-vscode')];
    // --useNodeIpc replaces tsserver's Content-Length framing on stdio with Node IPC messages
    const server = fork(path.join(root, 'node_modules/typescript/lib/tsserver.js'), ['--useNodeIpc', '--disableAutomaticTypingAcquisition', '--globalPlugins', 'vue-typescript-plugin-pack,typescript-svelte-plugin', '--pluginProbeLocations', probes.join(',')], {
        cwd: root,
        execArgv: ['--max-old-space-size=8192'],
        stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    });

    let seq = 0;
    const pending = new Map<number, (response: Response) => void>();
    server.on('message', (message: ts.server.protocol.Message) => {
        if (message.type === 'response') pending.get((message as Response).request_seq)?.(message as Response);
    });
    server.on('exit', (code) => {
        if (pending.size) throw new Error(`tsserver exited with code ${code} before answering`);
    });

    function send(command: string, args: object) {
        seq++;
        server.send({ seq, type: 'request', command, arguments: args });
        return seq;
    }

    async function request<T>(command: string, args: object): Promise<T> {
        const id = send(command, args);
        const response = await new Promise<Response>((resolve) => pending.set(id, resolve));
        pending.delete(id);
        if (!response.success) throw new Error(`tsserver ${command} failed: ${response.message}`);
        return response.body as T;
    }

    const errors: string[] = [];
    const deprecated: string[] = [];
    const inferred: string[] = [];
    const bar = progress('tsserver', files.length);
    const check = bar.track(async (file: string) => {
        const relative = path.relative(root, file);
        send('open', { file });
        const { configFileName } = await request<ts.server.protocol.ProjectInfo>('projectInfo', { file, needFileNameList: false });
        // an inferred project's name is a /dev/null path, not a tsconfig
        const owner = configFileName.endsWith('.json') ? path.relative(root, configFileName) : 'inferred project';
        if (!configFileName.endsWith('.json')) inferred.push(relative);
        const diagnostics = [...(await request<Diagnostic[]>('syntacticDiagnosticsSync', { file })), ...(await request<Diagnostic[]>('semanticDiagnosticsSync', { file }))];
        const format = ({ start, code, text }: Diagnostic) => `${relative}:${start.line}:${start.offset} TS${code} ${text.split('\n')[0]} [${owner}]`;
        errors.push(...diagnostics.filter((d) => d.category === 'error').map(format));
        // deprecated uses are suggestions (the editor's strikethrough), which tsc never reports
        const suggestions = await request<Diagnostic[]>('suggestionDiagnosticsSync', { file });
        const exempt = Object.keys(deprecatedExemptions[relative] ?? {});
        deprecated.push(...suggestions.filter((d) => d.reportsDeprecated && !exempt.some((name) => d.text.includes(`'${name}'`))).map(format));
        send('close', { file });
    });
    for (const file of files) await check(file);
    bar.done();
    // disconnect() sometimes leaves tsserver alive (about 1 run in 10), which keeps this process from exiting
    server.kill();

    for (const line of errors) console.log(line);
    for (const line of deprecated) console.log(`DEPRECATED ${line}`);
    for (const file of inferred) console.log(`INFERRED ${file}`);
    console.log(`\n${files.length} files, ${errors.length} errors, ${deprecated.length} deprecated uses, ${inferred.length} in an inferred project`);
    if (errors.length || deprecated.length) process.exitCode = 1;
}

if (import.meta.main) await main();
