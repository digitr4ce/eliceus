# Chat Config Panel — Implementation Plan

## Problem

The chat widget currently uses the collection's **main AI config** (`provider`, `encrypted_api_key`, `endpoint`, `model`) — the same config used for document extraction. Chat needs its own dedicated configuration so users can use a different model/provider for chatting vs. extraction (e.g., a cheaper/faster model for chat, a more capable one for extraction).

## Backend Changes

### 1. Collection Model (`be/app/models/collection.py`)

Add 5 new fields:

```python
chat_provider: str = Field(default="openai_compatible", max_length=50)
encrypted_chat_api_key: str = Field(default="", sa_column=sa.Column(sa.Text, nullable=False, server_default=""))
chat_endpoint: str = Field(default="", sa_column=sa.Column(sa.Text, nullable=False, server_default=""))
chat_model: str = Field(default="gpt-4o", max_length=100)
chat_system_prompt: str = Field(default="", sa_column=sa.Column(sa.Text, nullable=False, server_default=""))
```

### 2. Migration

New alembic migration: `20260506_0001_add_chat_config_columns.py`

```sql
ALTER TABLE collections ADD COLUMN chat_provider varchar(50) NOT NULL DEFAULT 'openai_compatible';
ALTER TABLE collections ADD COLUMN encrypted_chat_api_key text NOT NULL DEFAULT '';
ALTER TABLE collections ADD COLUMN chat_endpoint text NOT NULL DEFAULT '';
ALTER TABLE collections ADD COLUMN chat_model varchar(100) NOT NULL DEFAULT 'gpt-4o';
ALTER TABLE collections ADD COLUMN chat_system_prompt text NOT NULL DEFAULT '';
```

### 3. Schemas (`be/app/schemas/collection.py`)

- `CollectionBase`: add `chat_provider`, `chat_api_key`, `chat_endpoint`, `chat_model`, `chat_system_prompt`
- `CollectionCreate`: add same fields with defaults
- `CollectionRead`: add `chat_provider`, `chat_endpoint`, `chat_model`, `chat_system_prompt`, `chat_api_key_masked`

### 4. Endpoint (`be/app/api/v1/endpoints/collections.py`)

- `_collection_to_read()`: add `chat_api_key_masked=knowledge.get_collection_chat_masked_key(collection)`
- `create_collection()`: pass `chat_provider`, `chat_api_key`, `chat_endpoint`, `chat_model`, `chat_system_prompt`
- `update_collection()`: already handles via `CollectionUpdate` (inherits from `CollectionBase`)

### 5. Knowledge Service (`be/app/services/knowledge.py`)

- Add `get_collection_chat_api_key(collection)` — decrypts `encrypted_chat_api_key`
- Add `get_collection_chat_masked_key(collection)` — returns masked version
- Update `run_chat_stream()`: use `collection.chat_provider`, `chat_model`, `chat_endpoint`, and the decrypted chat API key instead of the main AI config fields. Use `collection.chat_system_prompt` as the system message (fall back to the current hardcoded prompt if empty).

## Frontend Changes

### 6. Types (`fe/src/types/collection.ts`)

- `Collection`: add `chat_provider`, `chat_endpoint`, `chat_model`, `chat_system_prompt`, `chat_api_key_masked`
- `CreateCollectionPayload`: add `chat_provider`, `chat_api_key`, `chat_endpoint`, `chat_model`, `chat_system_prompt`
- `UpdateCollectionPayload`: add same fields

### 7. New Component: `ChatConfigPanel`

`fe/src/components/dashboard/ChatConfigPanel/ChatConfigPanel.tsx`

- Same pattern as `AIConfigPanel` — react-hook-form + zod validation + Save button
- Fields: provider select, endpoint input (conditional), API key input (password), model input, system prompt textarea
- Props: `collection`, `onUpdate`, `isSaving`
- Reuses `PROVIDER_PRESETS` from `AIConfigPanel/constants.ts`

### 8. SidebarPanel (`fe/src/components/dashboard/SidebarPanel/SidebarPanel.tsx`)

- Add `"chat-config"` to `SidebarView` type
- Add new `<SelectItem>` in the dropdown: `MessageCircle` icon + "Chat Config"
- Render `<ChatConfigPanel>` when `view === "chat-config"`

### 9. Dashboard.tsx

- Pass `onUpdateCollection` and `isSaving` to the new sidebar view (already wired)

## File Summary

| File | Action |
|------|--------|
| `be/app/models/collection.py` | Add 5 chat fields |
| `be/alembic/versions/20260506_0001_add_chat_config_columns.py` | New migration |
| `be/app/schemas/collection.py` | Add chat fields to schemas |
| `be/app/api/v1/endpoints/collections.py` | Wire chat fields in read/create |
| `be/app/services/knowledge.py` | Add chat key helpers, update `run_chat_stream` |
| `fe/src/types/collection.ts` | Add chat fields to types |
| `fe/src/components/dashboard/ChatConfigPanel/ChatConfigPanel.tsx` | New component |
| `fe/src/components/dashboard/SidebarPanel/SidebarPanel.tsx` | Add chat-config view |
