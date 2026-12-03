import { execFileSync } from 'node:child_process';
import path from 'node:path';

const website = path.resolve(import.meta.dirname, '../..');
const git = (...args: string[]) => execFileSync('git', args, { cwd: website, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/** `category/page` -> commit date of the latest change to the page or its demos */
export function pageDates() {
    const dates = new Map<string, string>();
    // The boundary commit of a shallow clone touches every file, and a wrong lastmod makes Google ignore the field
    if (git('rev-parse', '--is-shallow-repository').trim() === 'true') return dates;
    let date = '';
    for (const line of git('log', '--format=%x00%cI', '--name-only', '--relative', '--', 'content').split('\n')) {
        if (line.startsWith('\0')) date = line.slice(1);
        const key = /^content\/([^/]+\/[^/]+)\//.exec(line)?.[1];
        // Newest commit first
        if (key && !dates.has(key)) dates.set(key, date);
    }
    return dates;
}
