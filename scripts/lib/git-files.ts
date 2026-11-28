import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { root } from './paths.ts';

// stdio 'pipe' keeps git's stderr out of the terminal; a failure already carries it in the thrown message
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: 'pipe' });

/** Tracked and untracked non-ignored files matching the pathspecs (all when none), relative to the repo root */
export function gitFiles(...pathspecs: string[]) {
    return (
        git('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...pathspecs)
            .split('\0')
            // --cached still lists files deleted in the worktree but not yet staged
            .filter((file) => file && fs.existsSync(path.join(root, file)))
    );
}

/** Files changed since the merge base with release plus uncommitted and untracked ones, deleted files excluded; CI's gate job classifies the same set */
export function changedFiles() {
    const lines = (...args: string[]) =>
        git(...args)
            .split('\n')
            .filter(Boolean);
    const [base] = lines('merge-base', 'HEAD', 'release');
    return { base, files: [...new Set([...lines('diff', '--name-only', '--diff-filter=d', base), ...lines('ls-files', '--others', '--exclude-standard')])] };
}
