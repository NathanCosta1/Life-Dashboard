---
name: life-dashboard-data-refresh
description: "Refresh and validate Life Dashboard data from Google Sheets and Docs. Use when source values change, a new module is updated, cache data looks stale, parser diagnostics appear, or subjective one-off statistics need recomputation."
argument-hint: "[module name, source file, or all]"
user-invocable: true
disable-model-invocation: false
---

# Life Dashboard Data Refresh

Use this workflow when source data changes or a dashboard result needs to be recomputed.

## Source-of-truth model

- Google Sheets and Google Docs remain server-only source stores.
- Environment variables in `.env.local` identify those sources.
- Parsers normalize source data into typed contracts and must preserve missing values, notes, and source diagnostics.
- Never infer a missing date, total, rating, status, genre, or measurement.
- The route UI should derive ordinary counts, distributions, rankings, and averages from normalized data.
- Subjective or presentation-only calculations may live in application code, but they must be documented and tested when their meaning is not obvious from the source.

## Refresh procedure

### When adding a module

Update this skill and the README in the same change whenever a module is added
or its source contract materially changes. At minimum, record:

- the module and source-of-truth environment variable,
- the inspected tabs, document sections, or named ranges,
- the inspector script and `package.json` command,
- the parser, loader, tests, and route locations,
- the cache and revalidation period,
- missing-value, unit, and plausible-value handling,
- subjective calculation rules for bespoke statistics,
- the expected manual refresh cadence.

1. Identify the module and source:

| Module | Source | Inspector |
|---|---|---|
| Finance | Multiple `GOOGLE_SHEET_ID_*` finance sheets | `npm run inspect:finance` |
| Music | `GOOGLE_SHEET_ID_MUSIC` | `npm run inspect:music` |
| Maddy / Song of the Year | `GOOGLE_DOC_ID_MF_SONG_OF_YEAR`; artwork metadata from iTunes Search, MusicBrainz, and Cover Art Archive | None |
| Meditation | `GOOGLE_SHEET_ID_MEDITATION` | `npm run inspect:meditation` |
| Games | `GOOGLE_SHEET_ID_GAMES` | `npm run inspect:games` |
| Games / Random / GOI Experiment | `GOOGLE_SHEET_ID_GAMES_GOI` | `npm run inspect:games-goi` |
| Fitness / Basketball | `GOOGLE_SHEET_ID_BASKETBALL` | `npm run inspect:basketball` |
| Fitness / Races | `GOOGLE_SHEET_ID_RACES` | `npm run inspect:races` |
| Games / Cornhole | `GOOGLE_SHEET_ID_CORNHOLE` | `npm run inspect:cornhole` |
| MISC / Screen Time | `GOOGLE_SHEET_ID_SCREEN_TIME` | `npm run inspect:screen-time` |
| MISC / Movies | `GOOGLE_SHEET_ID_MOVIES` | `npm run inspect:movies` |
| MISC / Quotes | `GOOGLE_SHEET_ID_QUOTES` | `npm run inspect:quotes` |
| Books | `GOOGLE_SHEET_ID_BOOKS` | `npm run inspect:books` |
| Jobs | `GOOGLE_SHEET_ID_JOBS` | `npm run inspect:jobs` |
| Secret | `GOOGLE_SHEET_ID_SECRET_SHEET` | `npm run inspect:secret` |
| Recipes | `GOOGLE_DOC_ID_RECIPES` | `npm run inspect:recipes` |
| Hikes | `GOOGLE_DOC_ID_HIKING` | `npm run inspect:hikes` |

### Quotes

- Source: `GOOGLE_SHEET_ID_QUOTES`, tab `Sheet1`, columns `Quote`, `Found Where`,
  `Explanation`, and `Notes`.
- Inspector: `scripts/inspect-quotes.mjs` / `npm run inspect:quotes`. It reports
  headers and row counts without printing quote text or notes.
- Parser and loader: `src/lib/misc/quotes/parser.ts` and
  `src/lib/misc/quotes/data.ts`; route and wheel: `src/app/misc/quotes` and
  `src/components/misc/quotes-wheel.tsx`.
- Reads are cached for one hour. Blank quote rows are skipped with a diagnostic;
  repeated quote text remains a separate source entry. The draw selects uniformly
  from nonblank quote rows, with no history or filtering. Refresh after source edits.

### Maddy / Song of the Year

- Source: `GOOGLE_DOC_ID_MF_SONG_OF_YEAR`; each populated line follows `year: song line`.
- Artwork metadata: public iTunes Search API, then MusicBrainz and Cover Art
  Archive when needed. A result is accepted only when normalized title and artist
  match the source line in either order; no fuzzy result is substituted.
- Parser and loader: `src/lib/maddy/data.ts`; artwork matching and lookup:
  `src/lib/music/itunes.ts`; cached route: `src/app/api/music/artwork/route.ts`;
  UI: `src/app/maddy/song-of-the-year/page.tsx` and
  `src/components/maddy/song-artwork.tsx`.
- Artwork URLs are persistently cached for 30 days and served with a matching
  CDN cache duration. Cover images remain hosted by their catalog providers; no
  artwork files are copied into the repository. Lookups run when the page is
  viewed, not during the deployment build. Failed and unmatched lookups show
  distinct placeholders.
- No inspector is needed because the page uses the existing Maddy document
  loader. Refresh after changing a song line; a cached artwork match expires
  within 30 days.

### Books / Reading Replay

- Source: `GOOGLE_SHEET_ID_BOOKS`, tab `goodreads_library_export`; no additional
  source or cache is introduced. Use `npm run inspect:books` to review headers,
  column coverage, shelf counts, and dated-year coverage without printing book
  titles or reviews.
- Monthly completion counts use records on the `read` shelf with a valid
  `Date Read`; the month is the recorded completion month. Undated records are
  excluded and counted separately in the all-years view.
- Estimated pages sum `Number of Pages` once per dated book record. Missing
  page counts are excluded and coverage is displayed. The figure estimates
  listed edition length, not pages physically read; `Read Count` is not
  multiplied because the export only supplies one `Date Read` per book and
  cannot assign earlier rereads to their months.
- Derived calculations and tests: `src/lib/books/reading-activity.ts` and
  `src/lib/books/reading-activity.test.ts`; UI: `src/components/books/reading-replay.tsx`.

### Music Discovery

- Source: the existing `GOOGLE_SHEET_ID_MUSIC` / `My Apple Music Library`
  annual Replay and Everything playlists; no new sheet contract is introduced.
- The searchable catalog includes artists and distinct tracks from annual lists
  and the album list. Featured artists are ranked by distinct annual years, then
  playlist count; all catalog entries remain searchable. The existing Music
  loader caches source reads for one hour.
- Optional AI recommendations send only the seed names, exploration setting,
  and user-entered preferences to the configured OpenRouter model. The full
  source sheet and listening map are not included. The route requests strict
  JSON-schema output and requires the selected provider to support all
  parameters, then normalizes common response shapes and reports the routed
  model. Its in-memory per-client request limit is best-effort, not shared
  across serverless instances, so provider-side usage limits are still required.
- UI and route: `src/app/music/discover`, `src/components/music/music-discovery.tsx`,
  and `src/app/api/music/recommendations/route.ts`. Focused behavior tests are in
  `src/lib/music/discovery.test.ts` and the recommendation route test.

2. Inspect the relevant source before changing it. Run the matching inspector and review:
   - Actual headers and tab names.
   - Populated row counts.
   - New or missing columns.
   - Source notes and formatting.
   - Suspicious values, especially units, zeros, dates, currencies, and ratings.

3. Correct source data rather than parser output when the source value itself is wrong.
   - Treat extra zeros, copied salary/hourly values, and wrong units as source corrections.
   - Do not silently divide, annualize, or repair a value unless the source contract explicitly defines that behavior.
   - Report implausible values through a parser diagnostic and let the user verify them.

4. Run the focused parser tests for the module.

   `npm test`

   Add or update focused parser tests for new columns, changed formats, missing values, and duplicate rows.

5. Refresh development cache by restarting the Next.js server if the previously loaded cached source remains visible. Next source reads use configured cache durations, commonly one hour.

6. Validate the route and mobile layout locally.

   `npm run dev`

7. Before completion, run:

   `npm run lint`
   `npm run build`

## Automatic behavior

- Normal source reads are already server-cached and periodically revalidated through the existing Next cache configuration.
- Google Sheets and Docs do not push changes into this dashboard. Automatic external refresh requires scheduled revalidation, deployment hooks, or webhook integration.
- No source should be treated as live data unless a push or polling implementation explicitly defines its latency.
- Until push infrastructure exists, practical refresh cadence is:
  - Finance, jobs, and books: check after bulk edits or at least weekly.
  - Music, games, meditation, and vault activity: check after adding records.
  - Recipes and hikes: inspect after source edits, since document paragraphs are less structured.

## Subjective statistics

For source-derived music stats, bespoke rankings, or other one-off analysis:

1. List the exact source fields used.
2. Define inclusion, de-duplication, missing-data, and tie-break rules.
3. Implement the calculation in or beside the module's parser.
4. Add focused tests for the calculation.
5. Keep source notes intact.
6. Remove visualizations if the source has insufficient data.

Examples of subjective updates:
- Music artist frequency after library or playlist changes.
- Music release-year ranking.
- Books average rating or annual reading wall.
- Jobs pay progression, compensation units, and current-role logic.

These calculations should not require a schema migration and should update automatically after source values are revalidated, when the calculation is truly derived from source data.
