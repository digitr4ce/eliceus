# AI Extraction Fixes - Implementation Plan

## 1. Fix `_compute_offsets()` — Context-aware LCS-based matching

### Work done (untested)
- `be/app/services/knowledge.py` — Replaced `_compute_offsets()` with context-aware version:
  - LLM returns a `context` field (~30 chars surrounding text)
  - For each label, iterates ALL regex matches and scores by LCS overlap with context
  - Picks the best-scoring unused occurrence
  - Falls back to sequential deduplicated matching if no context provided
  - Added helpers: `_lcs_len()` and `_best_context_match()`
- `be/app/services/knowledge.py` — Updated `DEFAULT_PROMPT_TEMPLATE` to request `context` field
- `be/app/schemas/ai.py` — Added `context: str = ""` to `ExtractedEntity` and `ExtractedEvent`
- `be/app/schemas/ai.py` — Added `SkippedEventInfo(label, event_id)` model
- `be/app/schemas/ai.py` — `SaveExtractionResponse.events_skipped` changed from `list[str]` to `list[SkippedEventInfo]`

### Test + fix checkpoint
1. Run extraction on a document where a phrase appears multiple times (e.g., "the king" appears 3 times). Verify offsets point to correct occurrences.
2. Manually inspect `_compute_offsets()` output in `save_extraction_results()`, `run_extraction()`, and `run_extraction_stream()` — all three must pass `context`.
3. Verify `context` field is present in the LLM response and not empty for typical extractions.
4. Run backend tests: `cd be && poetry run pytest`.

---

## 2. Agentic follow-up for events without entities

### Work done (untested — do NOT mark as working)
**Backend:**
- `be/app/schemas/__init__.py` — Added `EntityFollowUpRequest`, `EntityFollowUpResponse` to exports
- `be/app/schemas/ai.py` — Added `EntityFollowUpRequest`/`EntityFollowUpResponse` schemas
- `be/app/services/knowledge.py`:
  - Added `FOLLOW_UP_SYSTEM_PROMPT`, `FOLLOW_UP_USER_TEMPLATE`, `FollowUpEntitySchema`
  - Added `run_entity_follow_up()` — takes event, extracts surrounding text (200 chars each side), asks LLM for entities, creates them with `create_entity_from_span()`, links via `create_event_involves()`
  - Updated `save_extraction_results()` to return events without entities in response
- `be/app/api/v1/endpoints/collections.py` — Added `POST /{collection_id}/extract/entity-follow-up` endpoint

**Frontend:**
- `fe/src/api/knowledge.ts` — Added `runEntityFollowUp()` API function + `useEntityFollowUpMutation()` hook
- `fe/src/types/ai.ts` — Updated `ExtractionSaveSummary.events_skipped` from `string[]` to `Array<{ label: string; event_id: number }>`
- `fe/src/components/dashboard/AIExtractionsPanel/AIExtractionsPanel.tsx` — "Find entities" button in save summary + per-event in results list
- `fe/src/components/dashboard/AnnotateView/AnnotateView.tsx` — prop passthrough
- `fe/src/components/dashboard/SidebarPanel/SidebarPanel.tsx` — single "Find entities" banner for all events without entities
- `fe/src/pages/Dashboard.tsx` — `handleFindEntities()`, `entityFollowUpMutation`, toast action with "Find entities" button

### Test + fix checkpoint
1. Run extraction on a document that produces events without entities (e.g., standalone event like "raining").
2. Click "Find entities" — verify `POST` to endpoint returns entity suggestions and creates entity spans linked via `INVOLVES`.
3. Check sidebar "Find entities" banner shows for events without entities in the current document.
4. Verify events WITH entities do NOT show the banner.
5. Run `cd fe && npm run lint` (0 errors expected).

---

## 3. Fix highlight persistence and duplication

### Work done (untested)
- `fe/src/pages/Dashboard.tsx` — Added `setHighlightedSpanId(null)` in `handleDialogClose()`
- Rewrote SpanHighlight highlight mechanism:
  - Each mark component (`EntityMark`, `EventMark`, `RelationMark`, `AnnotatedSpan`) receives a `highlighted` boolean prop and renders its own amber pulse overlay internally
  - Removed the wrapper `<span>` with key changes that caused React unmount/remount and text duplication
  - Scrolling now uses `data-highlighted` attribute + `querySelector` instead of a ref

### Test + fix checkpoint
1. Click an entity/event/relation in the sidebar — verify amber highlight appears on the correct span.
2. Open a dialog (Entity/Event/Link edit) — verify highlight persists during dialog.
3. Close the dialog — verify highlight clears.
4. Open a popover on the highlighted span — verify highlight is still visible.
5. Test with overlapping annotations — verify the correct span gets highlighted and no text is duplicated.
6. Run `cd fe && npm run build` (0 tsc errors).

---

## Verification
- ✅ Frontend lint: no errors (3 pre-existing warnings)
- ✅ TypeScript check: no errors
- ✅ Frontend build: completed successfully
- ✅ Python syntax check: valid

## How to test
1. Run extraction on a document with duplicate entity names (e.g., "John" appears multiple times)
2. Verify that entities are correctly matched to their positions in the document
3. Save extraction results
4. For any amber events (events without entity overlap), click "Find entities" button
5. The LLM should identify entities in/near the event text and create them
6. Open/close entity creation dialog to verify highlight clears on dismiss
