// TODO: Is this really necessary?
export const COLLECTION_PANEL_TEXT = {
  collections: "Collections",
  documents: "Documents",
  parts: "Parts",
  noCollections: "No collections yet.",
  noDocuments: "No documents in this collection.",
  noParts: "No parts yet.",
  partLabel: (position: number) => `Part ${position + 1}`,
} as const
