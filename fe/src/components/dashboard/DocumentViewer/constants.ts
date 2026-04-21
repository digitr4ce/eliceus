// TODO: This approach needs updating for allowing translations.
export const DOCUMENT_VIEWER_TEXT = {
  editDocument: "Edit Document",
  document: (id: number) => `Document #${id}`,
  noDocument: "Select or create a document to begin annotating.",
  editTitle: "Title (optional)",
  editBody: "Body",
  save: "Save",
  saving: "Saving...",
  cancel: "Cancel",
  partLabel: (position: number) => `Part ${position + 1}`,
  addPart: "Add Part",
  editPart: "Edit part",
  deletePart: "Delete part",
  deletePartConfirm: (partLabel: string) => `Are you sure you want to delete ${partLabel}? This action cannot be undone.`,
  deleting: "Deleting...",
  deletePartSuccess: "Part deleted",
  deletePartError: "Failed to delete part",
} as const
