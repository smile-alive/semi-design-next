<script lang="ts" module>
    import type { ChatMessage } from './interface.js';

    // shared, so a chat without chats keeps the same list between renders
    const EMPTY_CHATS: ChatMessage[] = [];
</script>

<script lang="ts">
    import { followChats, followHints } from '@fibrae/semi-ai-foundation/base';
    import { cssClasses, isUnfinishedMessageStatus, strings } from '@fibrae/semi-ai-foundation/components/chat/constants';
    import ChatFoundation, { type ChatAdapter, type ChatState } from '@fibrae/semi-ai-foundation/components/chat/foundation';
    import { omitInstanceIds, createHookApi } from '@fibrae/semi-foundation/base';
    import { cssClasses as toastCssClasses } from '@fibrae/semi-foundation/components/toast/constants';
    import type { ToastInstance } from '@fibrae/semi-foundation/components/toast/toast-foundation';
    import { createToastListStore } from '@fibrae/semi-foundation/components/toast/toast-list-foundation';
    import { namedRole, handoverFocus, KEEP_INTERACTIVE_ATTRIBUTE } from '@fibrae/semi-foundation/utils';
    import '@fibrae/semi-ai-foundation/components/chat/chat.scss';
    import { IconChevronDown, IconDisc } from '@fibrae/semi-icons-svelte';
    import { useDefaultProps, useFoundation } from '@fibrae/semi-ui-svelte/base';
    import Button from '@fibrae/semi-ui-svelte/button/button.svelte';
    import Divider from '@fibrae/semi-ui-svelte/divider/divider.svelte';
    import { observeResize, useLocale } from '@fibrae/semi-ui-svelte/hooks';
    import type { ToastHookOptions } from '@fibrae/semi-ui-svelte/toast/interface';
    import ToastList from '@fibrae/semi-ui-svelte/toast/toast-list.svelte';
    import type { FileItem } from '@fibrae/semi-ui-svelte/upload/interface';
    import { semiGlobal } from '@fibrae/semi-ui-svelte/utils';
    import ChatBox from './chat-box/chat-box.svelte';
    import { setChatContext } from './context.js';
    import Hint from './hint.svelte';
    import InputBox from './input-box.svelte';
    import type { ChatProps } from './interface.js';

    type Foundation = ChatFoundation<ChatProps>;
    type Adapter = ChatAdapter<ChatProps>;
    type DragEventOnRoot = DragEvent & { currentTarget: EventTarget & HTMLDivElement };

    const defaults = useDefaultProps('Chat');

    let {
        chats = $bindable(),
        align = defaults('align', 'leftRight'),
        canSend = defaults('canSend'),
        classNames = defaults('classNames'),
        customMarkDownComponents = defaults('customMarkDownComponents'),
        enableUpload = defaults('enableUpload', true),
        escapeHtml = defaults('escapeHtml', true),
        hints = defaults('hints'),
        markdownRenderProps = defaults('markdownRenderProps'),
        mode = defaults('mode', 'bubble'),
        placeholder = defaults('placeholder'),
        roleConfig = defaults('roleConfig'),
        sendHotKey = defaults('sendHotKey', 'enter'),
        showClearContext = defaults('showClearContext', false),
        showStopGenerate = defaults('showStopGenerate', false),
        styles = defaults('styles'),
        uploadProps = defaults('uploadProps'),
        uploadTipProps = defaults('uploadTipProps'),
        onChatsChange,
        onClear,
        onHintClick,
        onInputChange,
        onMessageBadFeedback,
        onMessageCopy,
        onMessageDelete,
        onMessageGoodFeedback,
        onMessageReset,
        onMessageSend,
        onStopGenerator,
        topSlot,
        bottomSlot,
        title,
        avatar,
        roleAvatar,
        content,
        action,
        fullChatBox,
        inputArea,
        hintBox,
        divider,
        uploadButton,
        uploadTip,
        ...rest
    }: ChatProps = $props();

    const locale = useLocale('Chat');

    let container: HTMLDivElement | undefined = $state();
    let dropArea: HTMLDivElement | undefined = $state();
    let inputBox = $state<ReturnType<typeof InputBox>>();

    const toastStore = createToastListStore();
    const followedChats = $derived(followChats(chats));
    const followedHints = $derived(followHints(hints));

    const { foundation, states } = useFoundation<Foundation, Adapter, ChatProps, ChatState>(
        ChatFoundation,
        {
            get chats() {
                return followedChats;
            },
            get hints() {
                return followedHints;
            },
            get enableUpload() {
                return enableUpload;
            },
            get uploadProps() {
                return uploadProps;
            },
        },
        () => ChatFoundation.getInitialState(),
        () => ({
            getContainerRef: () => container!,
            notifyChatsChange: (next) => {
                chats = next;
                onChatsChange?.(next);
            },
            notifyLikeMessage: (message) => onMessageGoodFeedback?.(message),
            notifyDislikeMessage: (message) => onMessageBadFeedback?.(message),
            notifyMessageDelete: (message) => onMessageDelete?.(message),
            notifyMessageReset: (message) => onMessageReset?.(message),
            notifyClearContext: () => onClear?.(),
            notifyMessageSend: (text, attachment) => onMessageSend?.(text, attachment),
            notifyInputChange: (value) => onInputChange?.(value),
            notifyStopGenerate: (event) => onStopGenerator?.(event),
            notifyHintClick: (hint) => onHintClick?.(hint),
            manualUpload: (files) => inputBox?.insertFiles(files),
            getDropAreaElement: () => dropArea!,
        })
    );

    const toast = createHookApi<ToastHookOptions>(toastStore, {
        readGlobalDefaults: () => omitInstanceIds(semiGlobal.config.overrideDefaultProps?.Toast) as Partial<ToastInstance>,
    });

    const { PREFIX, PREFIX_DIVIDER } = cssClasses;
    const { ROLE } = strings;
    const currentChats = $derived(chats ?? EMPTY_CHATS);

    // a busy log defers announcements, so a streamed reply is read once it settles
    const streaming = $derived(isUnfinishedMessageStatus(currentChats.at(-1)?.status));
    const generating = $derived(showStopGenerate && streaming);
    const uploadWays = $derived(ChatFoundation.getUploadProps(enableUpload, uploadProps?.disabled));
    const showBackBottom = $derived(states().backBottomVisible && !generating);

    setChatContext({
        view: {
            get align() {
                return align;
            },
            get classNames() {
                return classNames;
            },
            get customMarkDownComponents() {
                return customMarkDownComponents;
            },
            get escapeHtml() {
                return escapeHtml;
            },
            get markdownRenderProps() {
                return markdownRenderProps;
            },
            get mode() {
                return mode;
            },
            get roleConfig() {
                return roleConfig;
            },
            get styles() {
                return styles;
            },
        },
        snippets: {
            get title() {
                return title;
            },
            get avatar() {
                return avatar;
            },
            get roleAvatar() {
                return roleAvatar;
            },
            get content() {
                return content;
            },
            get action() {
                return action;
            },
            get fullChatBox() {
                return fullChatBox;
            },
        },
        toast,
        likeMessage: foundation.likeMessage,
        dislikeMessage: foundation.dislikeMessage,
        resetMessage: foundation.resetMessage,
        deleteMessage: foundation.deleteMessage,
        copyMessage: (message) => onMessageCopy?.(message),
    });

    // The root's own listeners run after Chat's, so a listener that stops propagation cannot starve the drop area
    const onDragOver = (event: DragEventOnRoot) => {
        foundation.handleDragOver(event);
        rest.ondragover?.(event);
    };

    const onDragStart = (event: DragEventOnRoot) => {
        foundation.handleDragStart();
        rest.ondragstart?.(event);
    };

    const onDragEnd = (event: DragEventOnRoot) => {
        foundation.handleDragEnd();
        rest.ondragend?.(event);
    };

    // the stop and back-to-bottom buttons go away on their own; focus moves to the input instead of falling to the body
    const handoverToInput = (element: HTMLElement) => () => handoverFocus(element, inputBox?.getTextarea());

    export function resetMessage() {
        // no message started this reset, so onMessageReset reports null
        foundation.resetMessage(null);
    }

    export function clearContext() {
        foundation.clearContext();
    }

    export function scrollToBottom(animation?: boolean) {
        foundation.scrollToBottom(animation);
    }

    export function sendMessage(text: string, attachment?: FileItem[]) {
        foundation.sendMessage(text, attachment);
    }
</script>

<div {...rest} class={[PREFIX, rest.class]} role={namedRole(rest)} ondragend={onDragEnd} ondragover={onDragOver} ondragstart={onDragStart}>
    {#if uploadWays.dragUpload && states().uploadAreaVisible}
        <div bind:this={dropArea} class={[`${PREFIX}-dropArea`, classNames?.dropArea]} role="presentation" style={styles?.dropArea} ondragleave={foundation.handleContainerDragLeave} ondragover={foundation.handleContainerDragOver} ondrop={foundation.handleContainerDrop}>
            <span class="{PREFIX}-dropArea-text">{locale().locale.dropAreaText}</span>
        </div>
    {/if}
    <div class="{PREFIX}-inner">
        {@render topSlot?.()}
        <div class="{PREFIX}-content">
            <div {@attach observeResize(foundation.handleScrollContainerResize)} aria-busy={streaming} aria-label={locale().locale.messages} bind:this={container} class={[`${PREFIX}-container`, classNames?.messages]} role="log" style={styles?.messages} tabindex="-1" onscroll={foundation.containerScroll}>
                {#each currentChats as item, index (item.id ?? index)}
                    {#if item.role === ROLE.DIVIDER}
                        {#if divider}
                            {@render divider({ message: item })}
                        {:else}
                            <Divider class={[PREFIX_DIVIDER, classNames?.divider]} style={styles?.divider}>{locale().locale.clearContext}</Divider>
                        {/if}
                    {:else}
                        <ChatBox continueSend={index > 0 && item.role === currentChats[index - 1].role} isLast={index === currentChats.length - 1} message={item} />
                    {/if}
                {/each}
                {#if hints?.length}
                    <Hint class={classNames?.hint} {hintBox} {hints} itemClass={classNames?.hintItem} itemStyle={styles?.hintItem} onHintClick={foundation.handleHintClick} style={styles?.hint} />
                {/if}
            </div>
            <!-- outside the log: a toast inside it would be announced as one more log entry -->
            <div class="{PREFIX}-toast">
                <div class={toastCssClasses.WRAPPER} {...{ [KEEP_INTERACTIVE_ATTRIBUTE]: '' }}><ToastList store={toastStore} /></div>
            </div>
        </div>
        {#if showBackBottom}
            <span {@attach handoverToInput} class="{PREFIX}-action">
                <Button aria-label={locale().locale.backToBottom} class={[`${PREFIX}-action-content`, `${PREFIX}-action-backBottom`, classNames?.backBottom]} style={styles?.backBottom} type="tertiary" onclick={foundation.scrollToBottomWithAnimation}>
                    {#snippet icon()}
                        <IconChevronDown size="extra-large" />
                    {/snippet}
                </Button>
            </span>
        {/if}
        {#if generating}
            <span {@attach handoverToInput} class="{PREFIX}-action">
                <Button class={[`${PREFIX}-action-content`, `${PREFIX}-action-stop`, classNames?.stop]} style={styles?.stop} type="tertiary" onclick={foundation.stopGenerate}>
                    {#snippet icon()}
                        <IconDisc size="extra-large" />
                    {/snippet}
                    {locale().locale.stop}
                </Button>
            </span>
        {/if}
        <InputBox
            bind:this={inputBox}
            {canSend}
            clickUpload={uploadWays.clickUpload}
            disableSend={generating}
            dragUpload={uploadWays.dragUpload}
            {inputArea}
            inputBoxClass={classNames?.inputBox}
            inputBoxStyle={styles?.inputBox}
            inputClass={classNames?.input}
            inputStyle={styles?.input}
            onClear={foundation.clearContext}
            onInputChange={foundation.handleInputChange}
            onSend={foundation.sendMessage}
            pasteUpload={uploadWays.pasteUpload}
            {placeholder}
            sendClass={classNames?.send}
            {sendHotKey}
            sendStyle={styles?.send}
            {showClearContext}
            {uploadButton}
            {uploadProps}
            {uploadTip}
            {uploadTipProps}
        />
        {@render bottomSlot?.()}
    </div>
</div>
