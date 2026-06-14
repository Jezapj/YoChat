import type { ChatBadge } from '../data/chatData'

const BADGE_LABELS: Record<NonNullable<ChatBadge>, string> = {
  sub: 'SUB',
  mod: 'MOD',
  vip: 'VIP',
  founder: '★',
}

interface BadgeProps {
  type: ChatBadge
}

export function Badge({ type }: BadgeProps) {
  if (!type) return null

  return (
    <span className={`chat-badge chat-badge--${type}`} title={BADGE_LABELS[type]}>
      {BADGE_LABELS[type]}
    </span>
  )
}
