// Results of the host runner (run.ts): statuses, the expectedFailures rules and the terminal output.
import fs from 'node:fs';
import { stripVTControlCharacters } from 'node:util';
import type { ExpectedFailure } from './types.ts';

export type Status = 'PASS' | 'FAIL' | 'SKIP' | 'ENV' | 'XFAIL' | 'STALE';

export interface Result {
    host: string;
    id: string;
    status: Status;
    detail: string;
    log?: string;
    issue?: string;
}

export const LABELS: Record<Status, string> = { PASS: 'PASS', FAIL: 'FAIL', SKIP: 'SKIP', ENV: '环境', XFAIL: '预期失败', STALE: '清单过期' };

// With an expectedFailures entry, a pass means the entry is stale, and a failure counts as expected only when its
// message or log contains the recorded evidence
export function classify(result: Result, expected: ExpectedFailure | undefined): Result {
    if (expected == null || (result.status !== 'PASS' && result.status !== 'FAIL')) {
        return result;
    }
    if (result.status === 'PASS') {
        return { ...result, status: 'STALE', detail: 'passes; remove it from expectedFailures', issue: expected.issue };
    }
    if (failureText(result).includes(expected.evidence)) {
        return { ...result, status: 'XFAIL', issue: expected.issue };
    }
    return { ...result, detail: `expected ${expected.issue} (${expected.evidence}) but it failed otherwise: ${result.detail}`, issue: expected.issue };
}

// A server-level failure only says "HTTP 500" or "exited with 1"; its cause is in the step's log
function failureText({ detail, log }: Result) {
    return stripVTControlCharacters(`${detail}\n${log == null ? '' : fs.readFileSync(log, 'utf8')}`);
}

// One line per result as it is recorded
export function line({ host, id, status, detail }: Result) {
    return `${pad(LABELS[status], 8)} ${host} ${id}${detail && status !== 'SKIP' ? `: ${detail}` : ''}`;
}

export function table(results: Result[]) {
    const header = ['宿主', '变体', '检查', '结果', '问题', '说明'];
    const rows = results.map((result) => {
        const [variant, ...rest] = result.id.split('/');
        return [result.host, variant, rest.join('/'), LABELS[result.status], result.issue ?? '', result.status === 'SKIP' ? result.detail : ''];
    });
    const widths = header.map((title, column) => Math.max(width(title), ...rows.map((row) => width(row[column]))));
    return [header, ...rows].map((row) => row.map((cell, column) => pad(cell, widths[column])).join('  ')).join('\n');
}

// CJK labels take two terminal columns each
function width(text: string) {
    return text.replaceAll(/[⺀-￿]/g, '  ').length;
}

function pad(text: string, columns: number) {
    return text + ' '.repeat(Math.max(columns - width(text), 0));
}
