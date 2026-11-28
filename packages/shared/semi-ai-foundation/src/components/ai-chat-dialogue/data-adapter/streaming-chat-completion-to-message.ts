import { cloneDeep } from 'es-toolkit';
import { finishReasonToStatus, strings } from '../constants';
import type { CustomToolCall, FunctionToolCall, Message, OutputMessage, OutputText, Refusal } from '../foundation';
import type { ChatCompletionChunk, ChatCompletionToolCall, Delta } from './interface';

// processedCountByIndex counts the chunks already handled per `${request id}:${choice index}`
export interface StreamingChatState {
    processedCountByIndex?: Record<string, number>;
    previousResult?: Message[];
}

/** What one choice has streamed so far; appendDelta adds to it in place */
interface Accumulated {
    textContent: string;
    refusal: string;
    functionCall: { name: string; arguments: string };
    toolCalls: Array<FunctionToolCall & CustomToolCall>;
}

export default function streamingChatCompletionToMessage(chatCompletionChunks: ChatCompletionChunk[], state?: StreamingChatState): { messages: Message[]; state: StreamingChatState } {
    // New object: the caller's state must not be written to
    const processedCountByIndex = { ...state?.processedCountByIndex };

    // groupByIndex leaves holes for missing choice indexes, which map skips, so every group has a chunk
    const results = groupByIndex(chatCompletionChunks)
        .map((group: ChatCompletionChunk[], groupIndex: number) => {
            const id = group[0].id;
            const stateKey = `${id}:${group[0]?.choices?.[0]?.index ?? groupIndex}`;
            const previous = state?.previousResult?.[groupIndex];
            const newChunks = group.slice(Math.min(state?.processedCountByIndex?.[stateKey] ?? 0, group.length));
            if (newChunks.length === 0) {
                return previous;
            }
            processedCountByIndex[stateKey] = group.length;
            const accumulated = readAccumulated(previous);
            newChunks.forEach((chunk) => appendDelta(accumulated, chunk.choices[0].delta));
            return buildMessage(accumulated, id, getStatus(group));
        })
        .filter(Boolean) as Message[];

    return {
        messages: results,
        state: { processedCountByIndex, previousResult: cloneDeep(results) },
    };
}

/** Recovers the accumulated text, refusal and calls from the message built for the chunks handled before */
function readAccumulated(previous?: Message) {
    const accumulated: Accumulated = { textContent: '', refusal: '', functionCall: { name: '', arguments: '' }, toolCalls: [] };
    (previous?.content as OutputMessage[])?.forEach((item: OutputMessage) => {
        item.content?.forEach((content: OutputText | Refusal | FunctionToolCall) => {
            if (content.type === 'output_text') {
                accumulated.textContent += (content as OutputText).text;
            }
            if (content.type === 'refusal') {
                accumulated.refusal += (content as Refusal).refusal;
            }
        });
        // the legacy function_call has no id; tool calls do
        if (item.type === strings.MESSAGE_ITEM_TYPE.FUNCTION_CALL && !item.id) {
            accumulated.functionCall.name = (item as FunctionToolCall).name;
            accumulated.functionCall.arguments = (item as FunctionToolCall).arguments;
        }
        if ((item.type === strings.MESSAGE_ITEM_TYPE.FUNCTION_CALL || item.type === strings.MESSAGE_ITEM_TYPE.CUSTOM_TOOL_CALL) && item.id) {
            // Cloned: appendDelta appends in place
            accumulated.toolCalls.push(cloneDeep(item));
        }
    });
    return accumulated;
}

function appendDelta(accumulated: Accumulated, delta?: Delta) {
    const { functionCall, toolCalls } = accumulated;
    if (delta?.content) {
        accumulated.textContent += delta.content;
    }
    if (delta?.refusal) {
        accumulated.refusal += delta.refusal;
    }
    if (delta?.function_call) {
        if (delta.function_call.name) {
            functionCall.name += delta.function_call.name;
        }
        functionCall.arguments += delta.function_call.arguments ?? '';
    }
    delta?.tool_calls?.forEach((toolCall: ChatCompletionToolCall) => {
        // Only the first delta of a tool call carries id and name; later ones carry just the index
        // toolCalls is in first-appearance order, which is the order of index within the choice
        const curToolCall = toolCalls[toolCall.index];
        if (curToolCall) {
            if (toolCall.function?.name || toolCall.custom?.name) {
                curToolCall.name += toolCall.function?.name ?? toolCall.custom?.name;
            }
            if (toolCall.function) {
                curToolCall.arguments += toolCall.function.arguments ?? '';
            }
            if (toolCall.custom) {
                curToolCall.input += toolCall.custom.input ?? '';
            }
        } else {
            const { function: fn, custom } = toolCall;
            toolCalls.push({
                ...fn,
                ...custom,
                name: fn?.name ?? custom?.name ?? '',
                ...(fn ? { arguments: fn.arguments ?? '' } : { input: custom?.input ?? '' }),
                type: toolCall.function ? strings.MESSAGE_ITEM_TYPE.FUNCTION_CALL : strings.MESSAGE_ITEM_TYPE.CUSTOM_TOOL_CALL,
                id: toolCall.id,
            });
        }
    });
}

function buildMessage({ textContent, refusal, functionCall, toolCalls }: Accumulated, id: string, status: string) {
    toolCalls.forEach((toolCall) => {
        toolCall.status = status;
    });
    const outputMessage = [
        textContent !== '' && {
            type: 'output_text',
            text: textContent,
        },
        refusal !== '' && {
            type: 'refusal',
            refusal: refusal,
        },
    ].filter(Boolean);

    const outputResult = [
        outputMessage.length > 0 && {
            type: 'message',
            id: id,
            role: 'assistant',
            status: status,
            content: outputMessage,
        },
        functionCall.name !== '' && {
            type: 'function_call',
            ...functionCall,
        },
        ...toolCalls,
    ].filter(Boolean);

    return {
        id: id,
        role: 'assistant',
        content: outputResult,
        status: status,
    };
}

function groupByIndex(chatCompletionChunks: ChatCompletionChunk[]) {
    const groupedChunks = [];
    chatCompletionChunks.forEach((chunk) => {
        chunk.choices.forEach((choice) => {
            const curIndex = choice.index;
            if (!groupedChunks[curIndex]) {
                groupedChunks[curIndex] = [];
            }
            groupedChunks[curIndex].push({
                ...chunk,
                choices: [choice],
            });
        });
    });
    return groupedChunks;
}

function getStatus(chatCompletionChunks: ChatCompletionChunk[]) {
    const lastChunk = chatCompletionChunks.at(-1);
    return finishReasonToStatus(lastChunk.choices[0].finish_reason);
}
