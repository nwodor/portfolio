---
name: sdlc
description: >-
  Run this portfolio's software development lifecycle before changing code.
  Use when shipping a feature, fixing a bug, reviewing agent output, adding
  a check, or deciding whether a recurring correction belongs in an API, a
  lint or CI gate, or prose. Covers the inverted pyramid, the two frontends,
  the single posts collection, and how to prove a change on nwodor.xyz.
---

# Portfolio SDLC

This repo is the memory the next agent inherits. Put a recurring constraint in the strongest place that can hold it. Prose is the last resort.

## Inverted pyramid

Push guidance up this list. Do not add a weaker layer when a stronger one can express the rule.

1. **Architecture and APIs.** Make the right call natural and the wrong call hard to type.
2. **Types, lint, and CI.** Reject a precisely defined anti-pattern on every change.
3. **This skill and `AGENTS.md`.** Judgment only. If a sentence can become a type, a lint, or a script, delete the sentence after that lands.
4. **Review comments.** Never leave a correction here that will happen twice.

## What this tree actually is

Verified against the repo. Re-check the files before trusting a detail that may have moved.

- Two frontends share one Firebase project. `/`, `/projects`, `/research`, and `/certificates` render `app/(site)/`. `/about`, `/blog`, `/contact`, `/experience`, and `/services` render `app/portfolio-client.tsx`. `/work` redirects to `/projects`.
- Every library record is a document in the Firestore collection `posts`. Projects, research, and certificates are not separate collections. `app/(site)/project-data.ts`, `research-data.ts`, and `certificate-data.ts` are adapters over `app/blog-data.ts`.
- Visitor reads and owner writes are enforced in `firestore.rules` and `storage.rules`. Client checks are UX. A visitor who can still edit has a rules bug, not only a missing `if (!user)`.
- There is no test script, no Playwright config, and no `.github/workflows`. `npm run typecheck` and `npm run build` are the gates that exist. `npm run lint` is not clean, so agents treat it as optional. Do not add a third ignored check.
- `README.md` is one line. Do not invent a runbook elsewhere. Extend the commands below.

## Do not copy these

These are the patterns that already led agents astray. Fix the example you would have copied. Do not add a comment that says "don't do this" next to a live copy.

- **Firebase init is pasted, not shared.** `getApps().length ? getApps()[0] : initializeApp(firebaseConfig)` appears in `app/blog-data.ts`, `app/portfolio-client.tsx`, `app/(site)/upload-file.ts`, `app/(site)/useAdminAuth.ts`, `app/(site)/ProjectAdmin.tsx`, and twice in `app/(site)/AdminGate.tsx`. New code imports a shared helper once one exists. Until then, copy `useAdminAuth` (it signs non-owners out). Do not copy `ProjectAdmin`'s private `onAuthStateChanged`, and do not call `getAuth()` with no app the way `portfolio-client.tsx` does.
- **Two blog writers.** Preview posts go through `saveLibraryEntry` / `replaceLibraryEntry`. `portfolio-client.tsx` calls `addDoc` / `updateDoc` itself and can also write `localStorage`. A third writer is a bug.
- **Permission-denied fallback.** `saveLibraryEntry` retries by stuffing the record into `contentHtml` as `nwodor-library:`. That shape is a second schema. Do not add another marker.
- **Owner email is a string in four places.** `OWNER_EMAIL` in `app/blog-data.ts`, plus the same address inside `isOwner()` in both rules files, plus contact copy in `portfolio-client.tsx`. Changing one file does not change the others.
- **Legacy public ids.** `LEGACY_PUBLIC_POST_IDS` in `app/blog-data.ts` and `isLegacyPublicBlog()` in `firestore.rules` are two definitions of "old post." A new public post uses `section: "blog"` and `visibility: "public"`. It does not get a new hardcoded id.
- **`eslint-disable` for `<img>`.** Two disables exist (`CertificateFolder.tsx`, `stored-file.tsx`) because SVG and private blob URLs do not go through `next/image`. Do not add a third disable. Route the image through the component that already has the exception, or fix the rule.

## Prove the change

State the artifact before editing. Produce it before you claim the change worked. "Build passed" is not proof for a screen or a rule.

Commands that work today:

```bash
npm run typecheck
npm run lint
npm run build
HOSTNAME=127.0.0.1 PORT=3000 npm start
```

`npm start` needs the build. `npm run preview` serves `http://127.0.0.1:3001` with dev indicators hidden.

| Change | Proof |
| --- | --- |
| Public page copy or layout | Screenshot or recording of the exact route: `/`, `/blog`, `/projects`, `/research`, or `/certificates`. Anonymous, not signed in. |
| Blog still public | `/blog` shows the published posts. `/projects` shows the empty state. No publish or edit control is in the anonymous page. |
| Firestore or Storage rules | Rules unit tests, or a recorded denied write and an allowed public read. A green deploy log is not the proof. |
| Ask AI | One request against `/api/ask-ai` showing the status you claim (missing key, rate limit, or a real answer). |
| Motion, theme, dock | A short recording. A DOM dump misses it. |

There is no committed browser harness. `scripts/verify-preview.mjs` was removed. Do not claim a script ran if it is not in the tree.

## Where stronger checks pay off

Skip formal methods and property tests for the project, research, and certificate adapters. They are thin CRUD.

Spend tests on two stateful flows:

1. **Who can see a post.** `visibilityFor`, `isPublicBlogData`, `readPublicPosts`, `getLibraryEntries`, `isLegacyPublicBlog`, `isPublicBlogWrite`, `isPrivateWrite`. A document can be allowed by rules and hidden by the client, or the reverse.
2. **Where a file lands.** `uploadOwnerFiles` writes `library/{uid}/blog/` (world-readable get) or `library/{uid}/private/` (owner only). The wrong `UploadAccess` is a leak. `safeMediaUrl` must accept the URL the upload actually returns.

The fitting stack is Vitest for the pure functions and `@firebase/rules-unit-testing` for the rules. Not a theorem prover.

A statechart is for the person changing `blog-data.ts`: signed out, Firebase session, owner or rejected; full document or `nwodor-library:` marker; listed publicly or owner-only. Visitors do not need the chart.

## Phase 1, when the lifecycle itself is the task

Inspect the tree, `git log`, lint config, and this skill before recommending a process change. Cite paths and counts.

1. Search for suppressions and the copy-paste listed above. Name the file an agent would imitate.
2. Say how an unfamiliar agent runs the app and observes the changed route. Name the missing tool instead of describing a platform.
3. Pick at most two stateful flows for stronger tests. Say which CRUD you are skipping.
4. Delete or promote stale prose. A rule that repeats a type or a lint does not belong here.
5. Propose one small loop: a bug report is reproduced with the proof table above, fixed, and the failure becomes an API, a lint, or a test. Not a new paragraph.

## Phase 2, when a slice is approved

1. Name the proof artifact, then produce it.
2. A new lint or check cleans every current violation. No new `eslint-disable` left behind as an example.
3. Do not add prose for a constraint a type, a lint, or a script can enforce.
4. Run a new script from a clean shell against the route it claims to hit.
5. One reviewable slice. The next agent should inherit a smaller set of bad examples.

## Ablation

This skill is new, so it has no measured effect yet. If agents keep pasting `initializeApp` or adding a third blog writer after this file exists, the prose failed. Delete the paragraph and make the shared module or the lint. Do not add a longer warning.
