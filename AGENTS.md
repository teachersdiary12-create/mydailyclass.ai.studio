<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Assessment content lives in src/lib/assessment-data.ts and scoring rules in src/lib/scoring.ts (tested in scoring.test.ts); keep games data-driven so content can later move to the database.
- Student progress (src/lib/progress.ts) saves to the Cloud `results` table when signed in, localStorage as guest; games stay unaware of the store.
- Roles live in `user_roles` (admin/teacher/student); a signup trigger assigns student, or admin for the designated admin email; RLS via has_role/is_staff protects data, page guards are UI only.
- Class→subject→chapter list lives in src/lib/curriculum.ts (generated from the user's CSV); a chapter becomes playable by adding it to PLAYABLE.
- Game components shuffle options, so the item page renders games only after mount to avoid hydration mismatches.
- Each extra chapter assessment has its own data file (e.g. src/lib/c2ch22-data.ts), routes (/ca2-22, /ca2-22-item/$itemId) and item ids offset by chapter (2201–2210) so results stay separate in the shared results table; reusable games live in src/components/play/games2.tsx.
- Admin-pasted chapter assessments are JSON in the chapter_tools table (validated by src/lib/tool-schema.ts, rendered by ToolGame at /tool/$code); results item ids = 1_000_000+code*100+n so they never collide.
- Period numbers + lesson titles per chapter live in src/lib/periods-data.json (generated from ALL_SUBJECT.csv, keyed by chapter key "c/s/k") and load lazily via src/lib/periods.ts to keep the main bundle small; per-period slides go in the `lesson_slides` table keyed by (chapter_key, period_index).
