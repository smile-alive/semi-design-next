import { difference } from 'es-toolkit';
import { frameworks } from '../../src/lib/frameworks.ts';

type Baseline = Record<string, string[]>;

function reactKey(key: string) {
    const framework = frameworks.find((item) => item !== 'react' && key.includes(`/${item}/`));
    return framework && key.replace(`/${framework}/`, '/react/');
}

export function knownRules(key: string, baseline: Baseline) {
    const fallback = reactKey(key);
    return baseline[key] ?? (fallback ? baseline[fallback] : undefined) ?? [];
}

export function additionsOverReact(next: Baseline) {
    return Object.entries(next).flatMap(([key, rules]) => {
        const fallback = reactKey(key);
        if (!fallback) return [];
        return difference(rules, next[fallback] ?? []).map((rule) => ({ demo: key, rule }));
    });
}
