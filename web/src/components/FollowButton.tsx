/**
 * FollowButton — Standalone follow/unfollow toggle component.
 * Use everywhere (Discover, Profile, Feed) — single source of truth for follow logic.
 */

import { useState } from 'react'
import { userApi } from '../api/client'

interface FollowButtonProps {
    userId: string
    initialIsFollowing: boolean
    initialCount?: number
    showCount?: boolean
    onStateChange?: (isFollowing: boolean, newCount: number) => void
}

export default function FollowButton({
    userId,
    initialIsFollowing,
    initialCount = 0,
    showCount = false,
    onStateChange,
}: FollowButtonProps) {
    const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
    const [count, setCount] = useState(initialCount)
    const [isLoading, setIsLoading] = useState(false)
    const [isHovering, setIsHovering] = useState(false)

    async function handleClick(e: React.MouseEvent) {
        e.stopPropagation()
        e.preventDefault()
        if (isLoading) return

        const prevFollowing = isFollowing
        const prevCount = count
        const nextFollowing = !prevFollowing
        const nextCount = nextFollowing ? prevCount + 1 : Math.max(0, prevCount - 1)

        // Optimistic update — instant feedback
        setIsFollowing(nextFollowing)
        setCount(nextCount)
        setIsLoading(true)

        try {
            const res = await userApi.toggleFollow(userId)
            const payload = res.data?.data ?? res.data
            const serverFollowing: boolean = payload?.isFollowing ?? nextFollowing
            // Reconcile with server
            setIsFollowing(serverFollowing)
            onStateChange?.(serverFollowing, nextCount)
        } catch {
            // Roll back on network/server error
            setIsFollowing(prevFollowing)
            setCount(prevCount)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={e => e.stopPropagation()} // ensure card click doesn't swallow our button
        >
            <button
                type="button"
                onClick={handleClick}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                disabled={isLoading}
                aria-label={isFollowing ? 'Unfollow' : 'Follow'}
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '7px 16px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    fontFamily: 'inherit',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                    outline: 'none',
                    opacity: isLoading ? 0.65 : 1,
                    whiteSpace: 'nowrap',
                    minWidth: 90,
                    // Follow state styles
                    ...(isFollowing
                        ? {
                            background: isHovering ? 'rgba(232,64,64,0.12)' : 'rgba(255,255,255,0.06)',
                            border: isHovering ? '1px solid rgba(232,64,64,0.35)' : '1px solid rgba(255,255,255,0.15)',
                            color: isHovering ? '#E84040' : '#9090A8',
                        }
                        : {
                            background: 'rgba(201,168,76,0.12)',
                            border: '1px solid rgba(201,168,76,0.4)',
                            color: '#C9A84C',
                        }),
                }}
            >
                {isLoading
                    ? '…'
                    : isFollowing
                        ? (isHovering ? '✕ Unfollow' : '✓ Following')
                        : '+ Follow'}
            </button>

            {showCount && count > 0 && (
                <span style={{ fontSize: 12, color: '#6B6B85' }}>
                    {count}
                </span>
            )}
        </div>
    )
}
