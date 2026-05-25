# FOR_MVP

## Backend

### Graph (MVP Required)

- [x] Graph AGE queries for collection-scoped entities/events use `BELONGS_TO` edge but `ensure_collection_node` + `BELONGS_TO` edge between Document and Collection nodes isn't fully wired in `ensure_document_node`.
- [x] **Graph visualization is broken** — full graph view and filtered views (collection/document) show incorrect connections (e.g., Alice in Wonderland appears connected to Short Stories collection). Root cause: AGE node IDs are internal int64 values, not relational IDs, and Cypher queries lose variable binding after `COLLECT()`. The `fetch_filtered_graph` in `repositories/graph.py` was rewritten to use relational DB for scoping but edges from AGE still don't map correctly. Needs a full rethink of how graph data is fetched and correlated.
- [ ] Ability to write manual queries on the graph.

### Extraction research (MVP Required)

- [ ] https://aclanthology.org/2024.emnlp-main.548.pdf (Extract, Define, Canonicalize: An LLM-based Framework for Knowledge Graph Construction, Bowen Zhang, Harold Soh)
- [ ] https://aclanthology.org/2025.coling-main.500.pdf (Large Language Model-Based Event Relation Extraction with Rationales, Hu et al)
- [ ] https://arxiv.org/pdf/2410.01671 (BRIDGING CONTEXT GAPS: LEVERAGING COREFERENCE RESOLUTION FOR LONG CONTEXTUAL UNDERSTANDING, Liu et al)
- [ ] https://github.com/THU-KEG/MAVEN-ERE (Wang et al)
- [ ] Author-centric classification: ability to tag documents as IMPLICIT ME (for example, journal entries - they automatically talk about ME and MY interactions with other people)

### Semantic similarity (MVP Required)

- [x] Save embeddings of the text for semantic similarity.

### Chat (MVP Required)

- [x] Ask chatbot about the current collection, document, or document part — implemented with LangChain RAG chain using `CollectionRetriever`, SSE streaming, and `top_k` parameter
- [ ] AI system can write queries, reason if it has enough information, look up more information.

### AI Extraction (MVP REQUIRED)

- [ ] **AI extraction spans have wrong offsets** — LLM returns character offsets but they don't match actual text positions in the document. The `save_extraction_results()` function in `knowledge.py` passes these offsets directly to `create_entity_from_span()` and `create_event_from_span()`, creating spans that point to wrong text. Need to either: validate/correct offsets against the actual document body before saving, or switch to a multi-step extraction where the LLM first identifies entities/events and then offsets are computed programmatically via text matching.
- [ ] **`_compute_offsets()` is crude** — uses `str.find()` which only finds the first occurrence. If the same text appears multiple times in the document, offsets will be wrong. Needs a smarter matching strategy (e.g., context-aware search, or LLM providing surrounding context).
- [ ] **Agentic follow-up for events without entities** — when the LLM extracts an event that has no overlapping entity spans, instead of just saving it standalone, go back to the LLM with the event text and ask it to identify the missing entities. This would be part of a multi-step agentic system.
- [ ] **Highlight spans are wonky** — annotation highlights sometimes stick around and never turn off after deselecting. Need to investigate the `SpanHighlight` component's highlight state management and ensure highlights are properly cleared on selection change.

## Frontend

### Relations (MVP Required)

- [x] **Add Relations to Create Knowledge Graph Element dialog** — the creation dialog currently only supports Entity and Event. Add a Relation creation option with source/target selectors (entity/event dropdowns) and relation type input.
- [x] **Relations in other parts of the app** — ensure relations are visible and manageable everywhere entities/events are: graph detail panel, annotation views, sidebar navigation, etc.
- [x] **Debug relations not appearing in sidebar** — `fetch_relations_for_collection` query needs investigation. The Cypher UNION query for fetching entity/event nodes and then finding edges between them may not match the actual AGE graph structure. Need to verify edge directions and node properties.

### Nodes (MVP Required)

- [x] Add explainer tooltip for nodes with warning labels. E.g.: events with no entities.
- [x] Add ability to add more data to a node - no span proof necessary. Personal CRM style (add birthdates for people, for example).

### Forms (MVP Required)

- [ ] **Convert creation dialogs to react-hook-form + zod** — EntityDialog, EventDialog, and LinkDialog currently use raw `useState` for form state and validation. Project convention is `react-hook-form` + `zod` + `@hookform/resolvers/zod` (as used in AIConfigPanel, PromptConfigPanel). These dialogs should be refactored to use `useForm` with zod schemas for validation and `Controller` for controlled inputs. Specifically: EntityDialog (label, type, properties), EventDialog (label, type, from_entity_id, to_entity_id, properties), LinkDialog (from_type, from_id, to_type, to_id, relation).

### SidebarPanel (MVP Required)

- [ ] **Replace raw divs/spans/buttons with shadcn/ui components** — SidebarPanel uses many raw HTML elements where shadcn primitives already exist: `<button>` → `<Button>`, raw `<div>` cards → `<Card>`, relation badges → `<Badge>`. The relations section was extracted to `<RelationCard>` but the spans/entities/events sections still need the same treatment. The "only show in current part" checkboxes use raw `<input>` elements — these should use a reusable `<FilterCheckbox>` component.
