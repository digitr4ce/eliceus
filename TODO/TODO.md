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
- [ ] **Graph visualization is broken** — full graph view and filtered views (collection/document) show incorrect connections (e.g., Alice in Wonderland appears connected to Short Stories collection). Root cause: AGE node IDs are internal int64 values, not relational IDs, and Cypher queries lose variable binding after `COLLECT()`. The `fetch_filtered_graph` in `repositories/graph.py` was rewritten to use relational DB for scoping but edges from AGE still don't map correctly. Needs a full rethink of how graph data is fetched and correlated.
- [ ] Ability to write manual queries on the graph.
- [ ] Author-centric classification: ability to tag documents as IMPLICIT ME (for example, journal entries - they automatically talk about ME and MY interactions with other people)

### Extraction research

- [ ] https://aclanthology.org/2024.emnlp-main.548.pdf (Extract, Define, Canonicalize: An LLM-based Framework for Knowledge Graph Construction, Bowen Zhang, Harold Soh)
- [ ] https://aclanthology.org/2025.coling-main.500.pdf (Large Language Model-Based Event Relation Extraction with Rationales, Hu et al)
- [ ] https://arxiv.org/pdf/2410.01671 (BRIDGING CONTEXT GAPS: LEVERAGING COREFERENCE RESOLUTION FOR LONG CONTEXTUAL UNDERSTANDING, Liu et al)
- [ ] https://github.com/THU-KEG/MAVEN-ERE (Wang et al)

### Semantic similarity

- [ ] Save embeddings of the text for semantic similarity.

### Chat

- [x] Ask chatbot about the current collection, document, or document part — implemented with LangChain RAG chain using `CollectionRetriever`, SSE streaming, and `top_k` parameter
- [ ] AI system can write queries, reason if it has enough information, look up more information.
- [ ] **Chat config panel** — chat currently uses the collection's main AI config (provider/API key/model). Needs its own dedicated config: `chat_provider`, `chat_api_key`, `chat_endpoint`, `chat_model` fields on Collection model, migration, schema updates, `ChatConfigPanel` component, sidebar view, and update `run_chat_stream` to use these instead of main AI config.
- [ ] **Configurable `chat_top_k`** — add `chat_top_k` field to Collection model so users can configure how many document parts are retrieved as context per chat query and semantic search (currently defaults to 5).
- [ ] **Chat scope selector** — add UI to ChatWidget to choose scope (collection/document/part) similar to SemanticView's collection selector.

### OCR

- [ ] Ability to run OCR on images. PaddlePaddle, Docling, other frameworks? Online providers?
- [ ] Ability to mark and train OCR on your own handwriting.

### AI Training & Testing (see feat/todo-ai-features)

- [ ] Ability to config AI extractions for testing.
- [ ] Run multiple AIs at the same time, with different configs.
- [ ] Export files for training AI systems (structured, bio/iob2, jinja2 etc.).
- [ ] Ability to fit models using Naive Bayes, SVM, build your own pipelines - NER, coreference resolution etc.
- [ ] Visual workflow for AI configuration, node based.

### Testing

- [ ] No BE tests written yet.

### Configuration

- [ ] No `ENCRYPTION_KEY` set in production Docker config.

### AI Extraction

- [ ] **AI extraction spans have wrong offsets** — LLM returns character offsets but they don't match actual text positions in the document. The `save_extraction_results()` function in `knowledge.py` passes these offsets directly to `create_entity_from_span()` and `create_event_from_span()`, creating spans that point to wrong text. Need to either: validate/correct offsets against the actual document body before saving, or switch to a multi-step extraction where the LLM first identifies entities/events and then offsets are computed programmatically via text matching.
- [ ] **`_compute_offsets()` is crude** — uses `str.find()` which only finds the first occurrence. If the same text appears multiple times in the document, offsets will be wrong. Needs a smarter matching strategy (e.g., context-aware search, or LLM providing surrounding context).
- [ ] **Agentic follow-up for events without entities** — when the LLM extracts an event that has no overlapping entity spans, instead of just saving it standalone, go back to the LLM with the event text and ask it to identify the missing entities. This would be part of a multi-step agentic system.
- [ ] **Highlight spans are wonky** — annotation highlights sometimes stick around and never turn off after deselecting. Need to investigate the `SpanHighlight` component's highlight state management and ensure highlights are properly cleared on selection change.

### Migrations

- [ ] Alembic autogenerate still generates hash-based IDs (date-based format not automatic).

## Frontend

### State Management

- [ ] Dashboard prop drilling: `Dashboard.tsx` passes a growing number of props through `AnnotateView` → `DocumentViewer` and `CollectionPanel`. Consider consolidating shared state into a React context or Zustand store to simplify the component tree and make it easier to add new features.

### Relations

- [ ] **Add Relations to Create Knowledge Graph Element dialog** — the creation dialog currently only supports Entity and Event. Add a Relation creation option with source/target selectors (entity/event dropdowns) and relation type input.
- [ ] **Relations in other parts of the app** — ensure relations are visible and manageable everywhere entities/events are: graph detail panel, annotation views, sidebar navigation, etc.
- [ ] **Debug relations not appearing in sidebar** — `fetch_relations_for_collection` query needs investigation. The Cypher UNION query for fetching entity/event nodes and then finding edges between them may not match the actual AGE graph structure. Need to verify edge directions and node properties.

### Layout

- [ ] Sidebar ergonomics: the left (CollectionPanel) and right (SidebarPanel) sidebars are fixed-width and always visible. Add drag-to-resize and collapse/expand toggles so users can maximize the annotation area when needed.
- [ ] The AI Extraction panel once again is not full height. Why does the AI keep reworking it? Also make these resizable as well. Maybe look into a paneling system.

### Nodes

- [ ] Add explainer tooltip for nodes with warning labels. E.g.: events with no entities.
- [ ] Add ability to add more data to a node - no span proof necessary. Personal CRM style (add birthdates for people, for example).
- [ ] Make nodes and edges sidebar panel searchable instead of just displaying all nodes and edges.
