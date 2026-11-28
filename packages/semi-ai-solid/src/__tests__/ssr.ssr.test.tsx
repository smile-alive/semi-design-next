import { expect, it } from 'vite-plus/test';
import { expectServerCase, uncoveredExports } from '@test/solid/ssr.solid';
import * as entry from '..';
import { ssrCases } from './ssr-cases';

const nonComponents = ['getConfigureItem', 'chatCompletionToMessage', 'streamingChatCompletionToMessage', 'streamingResponseToMessage', 'responseToMessage', 'chatInputToMessage', 'chatInputToChatCompletion'];

it('守卫：AI 用例表覆盖入口的全部组件导出', () => {
    expect(uncoveredExports(Object.keys(entry), ssrCases, nonComponents)).toEqual({ uncovered: [], stale: [] });
});

it.each(ssrCases.map((ssrCase) => [ssrCase.name, ssrCase] as const))('%s', (_, ssrCase) => expectServerCase(ssrCase));
