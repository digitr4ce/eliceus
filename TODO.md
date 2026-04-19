# TODO

## Backend

### REFACTOR

- [] Simplify `list_annotations_for_document` in `repositories/spans.py`
  - Current: separate queries for spans, entities, events + O(n) alias graph queries
  - Use `selectinload(Span.entity)` and `selectinload(Span.event)` — leverages the `back_populates` relationships
  - Batch alias queries: single Cypher query for all entity alises instead of loop
  - Expected: 2-3 queries instead of 5+

### Transactions

- [] Standardize transaction handling — consider moving `session.commit()` calls from endpoints to repositories or service layer for consistency
  - Pros: consistent tx handling, less boilerplate, harder to forget commits
  - Cons: some endpoints need multi-operation transactions, would change existing behavior
  - Consider middle ground: repos commit after mutations, remove manual commits from endpoints