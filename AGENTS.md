# Agent notes

Follow `.cursor/skills/sdlc/SKILL.md` before changing this repo. That skill is the lifecycle. This file only lists the traps that are not yet a type, a lint, or a test.

- One Firestore collection, `posts`, backs the blog, projects, research, and certificates. Adapters live in `app/(site)/*-data.ts` and call `app/blog-data.ts`.
- `/` is the `(site)` preview. `/blog` and `/about` still render `app/portfolio-client.tsx`. Do not treat those as the same page.
- Publish through `saveLibraryEntry` / `replaceLibraryEntry`. Do not add another `addDoc` on `posts`.
- Owner checks in the client are not the security boundary. `firestore.rules` and `storage.rules` are.
- `npm run typecheck` and `npm run build` are the gates that pass today. `npm run lint` currently fails. There is no test script.

Do not grow this file. When one of these becomes mechanical, delete the bullet.
