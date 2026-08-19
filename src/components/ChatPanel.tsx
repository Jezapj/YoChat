import { useEffect, useRef, useState } from 'react'
import type { ChatMessage } from '../data/chatData'
import { Badge } from './Badge'

const EMOJI_REGEX = /(\p{Extended_Pictographic}+)/gu

function renderMessageText(text: string) {
  const parts = text.split(EMOJI_REGEX)
  return parts.map((part, i) => {
    if (part && /\p{Extended_Pictographic}/u.test(part)) {
      return (
        <span key={i} className="chat-emoji" aria-hidden>
          {part}
        </span>
      )
    }
    return part ? <span key={i}>{part}</span> : null
  })
}

interface ChatMessageRowProps {
  message: ChatMessage
}

function ChatMessageRow({ message }: ChatMessageRowProps) {
  return (
    <div
      className={`chat-message${message.isHighlight ? ' chat-message--highlight' : ''}`}
    >
      <Badge type={message.user.badge} />
      <span className="chat-username" style={{ color: message.user.color }}>
        {message.user.name}
      </span>
      <span className="chat-colon">:</span>
      <span className="chat-text">{renderMessageText(message.text)}</span>
    </div>
  )
}

interface ChatPanelProps {
  messages: ChatMessage[]
  viewerCount: number
  isLive: boolean
}

export function ChatPanel({ messages, viewerCount, isLive }: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pinnedRef = useRef(true)
  const [pinned, setPinned] = useState(true)

  useEffect(() => {
    const el = scrollRef.current
    if (!el || !pinnedRef.current) return
    el.scrollTop = el.scrollHeight
  }, [messages])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    if (atBottom === pinnedRef.current) return
    pinnedRef.current = atBottom
    setPinned(atBottom)
  }

  const jumpToLatest = () => {
    const el = scrollRef.current
    if (!el) return
    pinnedRef.current = true
    setPinned(true)
    el.scrollTop = el.scrollHeight
  }

  return (
    <aside className="chat-panel">
      <header className="chat-header">
        <div className="chat-header__title">
          <span className="chat-header__label">Stream Chat</span>
          {isLive && (
            <span className="live-pill">
              <span className="live-dot" />
              LIVE
            </span>
          )}
        </div>
        <div className="chat-header__meta">
          <span className="viewer-count">
            {viewerCount.toLocaleString()} viewers
          </span>
        </div>
      </header>

      <div className="chat-body">
        <div
          className="chat-messages"
          ref={scrollRef}
          onScroll={handleScroll}
        >
          {messages.length === 0 ? (
            <div className="chat-empty">
              <p>Chat will react to your video</p>
              <p className="chat-empty__hint">Share screen or upload to start</p>
            </div>
          ) : (
            messages.map((msg) => <ChatMessageRow key={msg.id} message={msg} />)
          )}
        </div>

        {!pinned && messages.length > 0 && (
          <button
            type="button"
            className="chat-jump"
            onClick={jumpToLatest}
          >
            Latest messages
          </button>
        )}
      </div>

      <footer className="chat-input-area">
        <div className="chat-input-fake">
          <span>Send a message</span>
          <span className="chat-input-fake__emote">💀</span>
        </div>
      </footer>
    </aside>
  )
}
