// Runs lint, format and test checks on files changed since the merge base with release, plus uncommitted and untracked ones.
// Usage: node scripts/check-changed.ts
// Output: each command with its own output; exits with the first failing command's code.
// CI's gate job classifies files the same way, see .github/workflows/ci.yml.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { frameworks } from '../lint/index.ts';
import { changedFiles } from './lib/git-files.ts';
import { readJson } from './lib/json.ts';
import { root } from './lib/paths.ts';

function run(command: string, ...args: string[]) {
    console.log(`\n$ ${command} ${args.join(' ')}`);
    const { status, error } = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
    if (error) throw error;
    if (status !== 0) process.exit(status ?? 1);
}

function main() {
    const scripts: Record<string, string> = readJson(path.join(root, 'package.json')).scripts;
    const { base, files: changed } = changedFiles();

    if (!changed.length) {
        console.log(`No changes since ${base}`);
        return;
    }

    const pick = (pattern: RegExp) => changed.filter((file) => pattern.test(file));
    const code = pick(/\.(?:[cm]?[jt]s|[jt]sx|vue|svelte|astro)$/);
    const styles = pick(/\.(?:scss|css|astro)$/);

    run('pnpm', 'run', 'lint:rules');
    if (code.length) run('vp', 'lint', '--deny-warnings', '--no-error-on-unmatched-pattern', ...code);
    if (styles.length) run('stylelint', '--max-warnings', '0', '--allow-empty-input', ...styles);
    if (changed.some((file) => file.startsWith('website/content/'))) run('pnpm', 'run', 'lint:docs');

    for (const { name, files } of frameworks) {
        const script = `lint:${name.toLowerCase()}`;
        if (script in scripts && changed.some((file) => files.some((glob) => path.matchesGlob(file, glob)))) run('pnpm', 'run', script);
    }

    run('vp', 'fmt', '--check', '--no-error-on-unmatched-pattern', ...changed);
    // --changed follows each test's imports, so a foundation change also selects the frameworks that use it
    run('vp', 'test', 'run', '--silent', '--changed', base, '--project', '!*-browser', '--passWithNoTests');
}

if (import.meta.main) main();
