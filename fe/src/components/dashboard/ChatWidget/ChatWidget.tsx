import { useEffect, useRef, useState } from "react"

import { MessageCircle, Send, Square, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useChat } from "@/hooks/useChat"
import type { Document, DocumentPart } from "@/types"

interface ChatWidgetProps {
  collectionId: number | null
  collectionTitle?: string
  documents?: Document[]
  documentParts?: DocumentPart[]
  selectedDocumentId?: number | null
  selectedPartId?: number | null
}

type ChatScope = "collection" | "document" | "part"

export function ChatWidget({
  collectionId,
  collectionTitle,
  documents = [],
  documentParts = [],
  selectedDocumentId,
  selectedPartId,
}: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState("")
  const [scope, setScope] = useState<ChatScope>("collection")
  const [scopeDocumentId, setScopeDocumentId] = useState<number | null>(selectedDocumentId ?? null)
  const [scopePartId, setScopePartId] = useState<number | null>(selectedPartId ?? null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const effectiveDocumentPartId = scope === "part" ? scopePartId : null

  const { messages, isStreaming, error, sendMessage, clearMessages, stopStreaming } =
    useChat({ collectionId, documentPartId: effectiveDocumentPartId })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSend = () => {
    if (!input.trim() || isStreaming) return
    sendMessage(input)
    setInput("")
  }

  if (!isOpen) {
    return (
      <button
        className="fixed bottom-6 right-6 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90"
        onClick={() => setIsOpen(true)}
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    )
  }

  return (
    <Card className="fixed bottom-6 right-6 flex h-[500px] w-80 flex-col shadow-xl">
      <div className="flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-medium">
          {collectionTitle ? `Chat — ${collectionTitle}` : "Chat"}
        </h3>
        <div className="flex gap-1">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={clearMessages}
              title="Clear chat"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setIsOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {collectionId && (
        <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
          <Select
            value={scope}
            onValueChange={(v) => setScope(v as ChatScope)}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="collection">Collection</SelectItem>
              <SelectItem value="document">Document</SelectItem>
              <SelectItem value="part">Document Part</SelectItem>
            </SelectContent>
          </Select>

          {scope === "document" && (
            <Select
              value={scopeDocumentId ? String(scopeDocumentId) : ""}
              onValueChange={(v) => setScopeDocumentId(Number(v))}
            >
              <SelectTrigger className="h-7 text-xs flex-1">
                <SelectValue placeholder="Select document..." />
              </SelectTrigger>
              <SelectContent>
                {documents.map((doc) => (
                  <SelectItem key={doc.id} value={String(doc.id)}>
                    {doc.title || `Document ${doc.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {scope === "part" && (
            <Select
              value={scopePartId ? String(scopePartId) : ""}
              onValueChange={(v) => setScopePartId(Number(v))}
            >
              <SelectTrigger className="h-7 text-xs flex-1">
                <SelectValue placeholder="Select part..." />
              </SelectTrigger>
              <SelectContent>
                {documentParts.map((part) => (
                  <SelectItem key={part.id} value={String(part.id)}>
                    Part {part.position + 1}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
        {!collectionId && (
          <div className="flex h-full items-center justify-center text-center">
            <p className="text-sm text-muted-foreground">
              Please select a collection to start chatting.
            </p>
          </div>
        )}

        {collectionId && messages.length === 0 && (
          <div className="flex h-full items-center justify-center text-center">
            <p className="text-sm text-muted-foreground">
              {scope === "collection" && "Ask about this collection."}
              {scope === "document" && (!scopeDocumentId ? "Select a document to scope chat." : "Ask about this document.")}
              {scope === "part" && (!scopePartId ? "Select a part to scope chat." : "Ask about this document part.")}
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`mb-2 max-w-[85%] rounded-lg px-3 py-2 text-sm ${
              msg.role === "user"
                ? "ml-auto bg-primary text-primary-foreground"
                : "mr-auto bg-muted"
            }`}
          >
            {msg.content || (msg.role === "assistant" && isStreaming ? "..." : "")}
          </div>
        ))}

        {error && (
          <div className="mb-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {collectionId && (
        <div className="flex shrink-0 gap-2 border-t p-3">
          <Input
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={isStreaming}
          />
          {isStreaming ? (
            <Button size="icon" variant="destructive" onClick={stopStreaming}>
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}
