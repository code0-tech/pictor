import React from "react"

const subscribe = () => () => {}

const getIsApplePlatform = () => /mac|iphone|ipad|ipod/i.test(navigator.userAgent)

/**
 * Whether the user is on an Apple platform (for showing ⌘/⌃ instead of Ctrl).
 *
 * Reading `navigator` during render breaks SSR: it is missing on older Node
 * versions and reports the server's user agent on newer ones, so the server
 * and client markup differ. The server snapshot is always `false`; React
 * re-renders with the real value right after hydration.
 */
export const useIsApplePlatform = (): boolean =>
    React.useSyncExternalStore(subscribe, getIsApplePlatform, () => false)
