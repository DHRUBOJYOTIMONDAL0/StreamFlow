import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import type { ChatMessage } from '../types';
export function ChatPanel({ messages, onSend, selfId }: { messages: ChatMessage[]; onSend: (text: string) => void; selfId: string }) {
  const [text, setText] = useState(''); const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  function submit(e: FormEvent) { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText(''); } }
  return <aside className="chat-panel panel">
    <div className="panel-heading"><div><strong>Room chat</strong><small>{messages.length} messages in this session</small></div><span className="live-dot"/></div>
    <div className="chat-messages">{messages.length === 0 && <div className="empty-chat">Say hello to everyone 👋</div>}
      {messages.map(message => <div className={`chat-message ${message.senderId === selfId ? 'mine' : ''}`} key={message.id}>
        <div className="message-meta"><strong>{message.senderName}</strong><time>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>
        <p>{message.text}</p>
      </div>)}<div ref={endRef}/>
    </div>
    <form className="chat-form" onSubmit={submit}><input value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder="Message your friends…" aria-label="Chat message"/><button className="icon-button primary" aria-label="Send message"><Send size={17}/></button></form>
  </aside>;
}
