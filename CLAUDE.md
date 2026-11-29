# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

This is a Git repository (default branch `main`). The only project is `todo/`, a TODO app.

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
