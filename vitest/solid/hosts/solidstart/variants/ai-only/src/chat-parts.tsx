import { Chat } from '@fibrae/semi-ai-solid';

const roleConfig = { user: { name: 'User' }, assistant: { name: 'Assistant' } };
const chats = [
    { role: 'user', id: '1', content: 'UserSays' },
    { role: 'assistant', id: '2', content: 'AssistantSays' },
];

export default function ChatParts() {
    return (
        <div id="chat-box">
            <Chat chats={chats} roleConfig={roleConfig} />
        </div>
    );
}
