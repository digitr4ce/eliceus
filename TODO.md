# TODO

## Backend

### REFACTOR

- [ ] Simplify `list_annotations_for_document` in `repositories/spans.py`
  - Current: separate queries for spans, entities, events + O(n) alias graph queries
  - Use `selectinload(Span.entity)` and `selectinload(Span.event)` — leverages the `back_populates` relationships
  - Batch alias queries: single Cypher query for all entity alises instead of loop
  - Expected: 2-3 queries instead of 5+

### Transactions

- [ ] Standardize transaction handling — consider moving `session.commit()` calls from endpoints to repositories or service layer for consistency
  - Pros: consistent tx handling, less boilerplate, harder to forget commits
  - Cons: some endpoints need multi-operation transactions, would change existing behavior
  - Consider middle ground: repos commit after mutations, remove manual commits from endpoints

### Graph

- [ ] Graph AGE queries for collection-scoped entities/events use `BELONGS_TO` edge but `ensure_collection_node` + `BELONGS_TO` edge between Document and Collection nodes isn't fully wired in `ensure_document_node`.

### Testing

- [ ] No BE tests written yet.

### Configuration

- [ ] No `ENCRYPTION_KEY` set in production Docker config.

### Migrations

- [ ] Alembic autogenerate still generates hash-based IDs (date-based format not automatic).

## Frontend

### State Management

- [ ] Dashboard prop drilling: `Dashboard.tsx` passes a growing number of props through `AnnotateView` → `DocumentViewer` and `CollectionPanel`. Consider consolidating shared state into a React context or Zustand store to simplify the component tree and make it easier to add new features.

### Layout

- [ ] Sidebar ergonomics: the left (CollectionPanel) and right (SidebarPanel) sidebars are fixed-width and always visible. Add drag-to-resize and collapse/expand toggles so users can maximize the annotation area when needed.
