import { describe, expect, it } from 'vite-plus/test';
import { resolveSmartAlign } from '../smart-align';

describe('resolveSmartAlign', () => {
    it.each([
        { offset: 500, atStart: 500, atEnd: 400, expected: 'auto' },
        { offset: 900, atStart: 500, atEnd: 400, expected: 'auto' },
        { offset: 100, atStart: 500, atEnd: 400, expected: 'auto' },
        { offset: 1501, atStart: 500, atEnd: 400, expected: 'center' },
        { offset: 0, atStart: 5000, atEnd: 4900, expected: 'center' },
    ])('offset $offset 对应 $expected', ({ offset, atStart, atEnd, expected }) => {
        expect(resolveSmartAlign({ offset, viewport: 1000, atStart, atEnd })).toBe(expected);
    });
});
