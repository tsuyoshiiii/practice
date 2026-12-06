# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

This is a Git repository (default branch `main`) with two independent TODO apps: `todo/` (plain HTML/CSS/JS) and `todo-next/` (Next.js). Subfolders are tracked by this one repo — do not `git init` inside them.

## todo-next/ (Next.js TODO app)

- Next.js 16 (App Router, Turbopack, Cache Components enabled by default), React 19, TypeScript, Tailwind CSS v4. Read `todo-next/AGENTS.md`: this Next.js version differs from older ones, so check `todo-next/node_modules/next/dist/docs/` before using an API.
- Commands (run in `todo-next/`): `npm run dev`, `npm run lint`, `npm run build`, `npm start`. There is no unit-test setup. Node.js and npm are on the Windows PATH (run them from PowerShell).
- `src/lib/todo-store.ts` is a small external store over `localStorage` (key `todo-next.v1`), read with `useSyncExternalStore`. Its server snapshot is `null`, so the server HTML shows "読み込み中…" and the client fills in the list after hydration. This avoids hydration mismatches; keep any `localStorage` access inside this store.
- `src/components/todo-app.tsx` is the single client component (`"use client"`); `src/app/page.tsx` stays a server component that renders it. The page is prerendered as static.
- Design: chic monochrome gray palette (graphite accent in light mode, silver accent in dark mode). All colors are CSS variables in `src/app/globals.css` (with a dark-mode override) exposed to Tailwind as `bg-paper`, `bg-card`, `text-ink`, `text-ink-soft`, `text-muted`, `border-line`, `bg-accent`, `text-on-accent`, `text-danger`, etc. Use these tokens, not raw Tailwind colors. Fonts via `next/font/google`: Zen Kaku Gothic New (`font-sans`), Shippori Mincho (`font-serif`, headings) and Cormorant Garamond (`font-display`, dates and numbers; falls back to Shippori Mincho for Japanese).
- Due dates: each todo has `due: "YYYY-MM-DD" | null` (a local calendar date, not a timestamp). `todo-store.ts` validates it on load, so older saved data without `due` still works. `src/lib/due.ts` holds the date math and labels (今日まで / 明日まで / N日超過) and `useTodayKey()` (server snapshot `null`, refreshes every minute so labels roll over at midnight). The date picker is a visually hidden `<input type="date">` opened with `showPicker()` from a button (`DuePicker`); clearing it in the native picker removes the due date.
- Deployed on Vercel as a separate project from `todo/` (same GitHub repo, Root Directory `todo-next`, framework auto-detected as Next.js); pushes to `main` auto-deploy. Live at https://practice-todo-next.vercel.app/.
- The new-task input is a controlled input with `onSubmit`, not a React form `action`: the action's deferred form reset could wipe text typed right after pressing Enter.
- In the inline edit field, Enter/Escape call `preventDefault()`: focus moves to the item's "編集" button on save, and without it the same Enter keypress re-opens the editor.

## todo/ (TODO app)

- Plain HTML/CSS/JavaScript with no dependencies and no build step: open `todo/index.html` in a browser to run it. There is no lint or test tooling (Node.js is not installed).
- `index.html` holds the static markup; `app.js` (an IIFE, no modules so it works from `file://`) owns state and rendering; `style.css` holds the styles with color tokens on `:root` and a dark-mode override.
- State is an array of `{ id, title, completed }` saved to `localStorage` under the key `todo-app.v1`. Every change goes through `commit()` (save, then full re-render via `render()`). The filter (all / active / completed) lives in the URL hash (`#/`, `#/active`, `#/completed`).
- User text is inserted with `textContent` only — never `innerHTML`.
- The inline edit field uses the class `edit-input`; the per-item buttons use `item-btn edit` / `item-btn delete`. Keep these distinct, since a shared class broke selectors before.

## Repository

- Remote `origin`: https://github.com/tsuyoshiiii/practice (public), managed with the GitHub CLI (`gh`). Everything committed here is publicly visible.
- GitHub Pages: `.github/workflows/pages.yml` deploys only the `todo/` folder on pushes to `main` that touch `todo/**` (or via manual dispatch). Live at https://tsuyoshiiii.github.io/practice/.
- Vercel: the GitHub repo is imported into Vercel with Root Directory `todo` and Framework Preset "Other" (no build step); pushes to `main` auto-deploy. Live at https://practice-todo-delta.vercel.app/. Configured in the Vercel dashboard — there is no `vercel.json`.
- `gh` is on the Windows PATH but not on the Git Bash PATH; run `gh` from PowerShell.
- Commit identity is set locally for this repo only (GitHub noreply email), not globally.
- Environment is Windows; Git may warn about LF→CRLF conversion, which is expected.
