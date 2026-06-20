---
name: AppContext interface decisions
description: Non-obvious interface decisions made in AppContext that downstream screens depend on
---

# AppContext Interface Decisions

## submitIdVerification signature
```typescript
submitIdVerification(workerId: string, frontUri: string, backUri: string): Promise<void>
```
Stores `idFrontUri` and `idBackUri` on the Worker object so admin can view them.

## sendMessage signature
```typescript
sendMessage(convId, senderId, senderName, text, imageUri?: string): Promise<void>
```
When `imageUri` is set, stores `messageType: 'image'` and the preview shows `📷 صورة`.

## updateWorkerProfile
```typescript
updateWorkerProfile(workerId: string, updates: { bio?, priceMin?, priceMax?, experience?, areas? }): Promise<void>
```
Partial update — only provided fields are overwritten.

## Worker fields added
- `idFrontUri?: string` — front of ID card photo URI
- `idBackUri?: string` — back of ID card photo URI
- `idSubmitted?: boolean` — set when worker uploads ID
- `idVerified?: boolean` — set when admin approves

## PortfolioItem fields added
- `mediaType?: 'photo' | 'video'` — used to show play icon overlay in gallery

## ChatMessage fields added
- `imageUri?: string` — URI of image attachment
- `messageType?: 'text' | 'image'` — controls bubble rendering
