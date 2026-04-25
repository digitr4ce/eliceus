export const TEXT_XS = "text-[10px]"
export const TEXT_XS_MUTED = "text-[10px] text-muted-foreground"
export const TEXT_XS_FONT_MEDIUM = "text-[10px] font-medium"

export const DEFAULT_EXTRACTION_PROMPT = `You are a knowledge graph extraction assistant. Analyze the document below and extract entities, events, and their relationships.

## Entity Types to Extract
{{entity_types}}

## Event Types to Extract
{{event_types}}

## Instructions
{{instructions}}

## Document
{{document}}

## Output Format
Return a JSON object with this exact structure:
{
  "entities": [
    {"label": "exact text from document", "type": "entity type"}
  ],
  "events": [
    {"label": "exact text from document", "type": "event type"}
  ],
  "relations": [
    {"source": "entity or event label", "target": "entity or event label", "relation": "relation type"}
  ]
}

Rules:
- The "label" field must be the EXACT text as it appears in the document — do not modify, summarize, or paraphrase
- Only extract types listed above
- Relations should reference entity/event labels you have extracted
- Use only relation types that are uppercase with underscores (e.g., LOCATED_IN, PART_OF, CAUSED_BY)
- If no items found for a category, return an empty array`