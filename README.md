# NetStudy — Netflix-Style Syllabus Streaming Platform (Web + Mobile)

Built for **IIIT Bhopal** students (and extensible to any institute) to stream complete semester syllabi—organized strictly by **Institute → Branch → Course → Semester → Subject → Unit (Season) → Topic (Episode)**—with a progressive exam readiness dashboard.

## Project Structure

- `apps/web` — Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + JWT Auth
- `apps/mobile` — React Native (Expo) + TypeScript + `react-native-youtube-iframe`
- `packages/shared` — Shared TypeScript domain types
- `supabase/schema.sql` — Production PostgreSQL / Supabase schema with exam-night indexes

## Demo Account

- **Email:** `student@iiitbhopal.ac.in`
- **Password:** `iiitbhopal123`

## Running Locally

### 1. Web App & Backend API

```bash
cd apps/web
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### 2. Mobile App (Expo)

```bash
cd apps/mobile
npm install
npm start
```

Set `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:3000` if testing on a physical phone (or use `http://10.0.2.2:3000` for Android Emulator).

## Scaling to 1,000s of Concurrent Users

1. **PostgreSQL + Connection Pooling**: Apply `supabase/schema.sql` to Supabase/Neon and point `DATABASE_URL` to your pooled Postgres URL.
2. **Redis Syllabus Caching**: Replace the in-memory TTL store in `apps/web/src/lib/cache.ts` with Upstash Redis so syllabus reads never hit Postgres.
3. **Zero-Bandwidth Video Delivery**: Curated YouTube/NPTEL lectures stream directly from YouTube's global CDN with automatic fallback video switching if an embed fails.
