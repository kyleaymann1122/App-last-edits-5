---
name: Support chat stale closure fix
description: How to avoid stale closure bugs when async functions call setSupportChats and then immediately read the new state
---

# Support Chat Ref Pattern

## The rule
All support chat async functions (`getOrCreateSupportChat`, `addSupportMessage`, `escalateSupportChat`, etc.) must read from and write to `supportChatsRef.current`, never from the `supportChats` closure variable.

## Why
`setSupportChats(newValue)` queues a re-render — it does NOT update the closure variable synchronously. If `addSupportMessage` is called immediately after `getOrCreateSupportChat` (which calls `setSupportChats`), the closure-captured `supportChats` still contains the OLD array without the newly created chat. The map/find in `addSupportMessage` silently skips the new chat ID.

## How to apply
In `AppProvider`:
1. Declare `const supportChatsRef = useRef<SupportChat[]>([])`.
2. Keep in sync: `supportChatsRef.current = supportChats` as a bare statement in the component body (runs every render).
3. In every support chat function: read from `supportChatsRef.current`, then after computing `updated`, set BOTH `supportChatsRef.current = updated` AND `setSupportChats(updated)` before awaiting AsyncStorage.
4. Same pattern needed if `isLoading` must be waited on before `initChat` — add `!isLoading` guard to the useEffect in help.tsx.
