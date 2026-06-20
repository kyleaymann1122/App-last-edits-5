# WeDoDo — خدمات منزلية

Mobile-first Arabic RTL marketplace app connecting Egyptian homeowners with trusted local tradespeople (workers).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- App entry: `artifacts/mobile/app/`
- Shared context + persistence: `artifacts/mobile/context/AppContext.tsx`
- Translation keys: `artifacts/mobile/constants/translations.ts`
- Static data (services, areas): `artifacts/mobile/constants/data.ts`
- Color/theme hook: `artifacts/mobile/hooks/useColors.ts`
- Map (native only): `artifacts/mobile/components/MapViewScreen.native.tsx`
- Map web fallback: `artifacts/mobile/components/MapViewScreen.tsx`

## Architecture decisions

- **RTL**: Explicit styles only (`textAlign: 'right'`, `flexDirection: 'row-reverse'`) — NO `I18nManager.forceRTL`
- **Persistence**: Full AsyncStorage — no backend DB. Keys prefixed `@wedodo_*`
- **Map**: `MapViewScreen.native.tsx` for mobile; DO NOT add react-native-maps to `app.json` plugins
- **AI Support**: Rule-based chatbot only (no API key) with escalation to human admin via AppContext `supportChats`
- **OTP**: Demo code `"1234"` always works; Admin creds: `abd@wedodo.net / a1234`

## Product

- **Customers**: Post repair requests → receive worker offers → compare & accept → in-app chat
- **Workers**: Browse matching leads → send priced offers → manage portfolio of past work photos
- **Map**: Role-based — customers see workers only; workers see requests only; both swipeable bottom sheet
- **Admin dashboard**: Approve/block workers, verify IDs, manage users/requests, reply to escalated support chats, view revenue
- **AI Support Chatbot**: 13-topic knowledge base with escalation to human agent; chat stored in AppContext
- **Conversations**: Full in-app messaging after offer acceptance; accessible from requests screen or profile

## User preferences

- Colors: primary `#1A6B3C`, accent `#F4900A`, bg `#F0F2F5`
- Font: Cairo (Arabic), all variants loaded via expo-google-fonts
- Stack: Expo Router v6, React Native, AsyncStorage (no backend for mobile)

## Gotchas

- `ImagePicker.MediaTypeOptions.Images` — use this, NOT `MediaType.images`
- Type assertions in JSX must use `as unknown as T[]` pattern, NOT inline `as T[].map(...)` — causes TS1005
- Map markers need `.lat` and `.lng` fields on Worker/ServiceRequest objects
- `conversations` route added to Stack in `app/_layout.tsx`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
