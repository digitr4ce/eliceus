import { useState } from "react"
import { CheckCircle, Circle, Plus, Trash2, Power, PowerOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TEXT_XS_MUTED } from "@/lib/constants"
import type { ModelRegistryEntry } from "@/types"

type ModelRegistryPanelProps = {
  models: ModelRegistryEntry[]
  onRegister: (name: string, path: string) => void
  onUnregister: (name: string) => void
  onLoad: (name: string) => void
  onUnload: (name: string) => void
}

export function ModelRegistryPanel({
  models,
  onRegister,
  onUnregister,
  onLoad,
  onUnload,
}: ModelRegistryPanelProps) {
  const [name, setName] = useState("")
  const [path, setPath] = useState("")

  const handleRegister = () => {
    if (name && path) {
      onRegister(name, path)
      setName("")
      setPath("")
    }
  }

  return (
    <div className="space-y-3">
      {/* Register form */}
      <Card>
        <CardHeader>
          <CardTitle>Register Model</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>
            <Label htmlFor="model-name" className="text-xs">Name</Label>
            <Input
              id="model-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="qwen-7b"
              className="text-xs"
            />
          </div>
          <div>
            <Label htmlFor="model-path" className="text-xs">GGUF Path</Label>
            <Input
              id="model-path"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="/models/qwen-7b.Q4_K_M.gguf"
              className="text-xs"
            />
          </div>
          <Button
            size="sm"
            className="text-xs"
            onClick={handleRegister}
            disabled={!name || !path}
          >
            <Plus className="mr-1 h-3 w-3" /> Register
          </Button>
        </CardContent>
      </Card>

      {/* Model list */}
      {models.length > 0 ? (
        <div className="space-y-2">
          {models.map((model) => (
            <Card key={model.name}>
              <CardContent className="flex items-center gap-3 p-3">
                {/* Status icon */}
                {!model.file_exists ? (
                  <Trash2 className="h-4 w-4 shrink-0 text-destructive" />
                ) : model.is_loaded ? (
                  <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate">{model.name}</p>
                  <p className={TEXT_XS_MUTED}>{model.model_path}</p>
                </div>

                {/* Size */}
                <span className={TEXT_XS_MUTED}>{model.file_size_mb} MB</span>

                {/* Actions */}
                <div className="flex gap-1">
                  {model.file_exists && !model.is_loaded && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => onLoad(model.name)}
                      title="Load model"
                    >
                      <Power className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {model.is_loaded && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => onUnload(model.name)}
                      title="Unload model"
                    >
                      <PowerOff className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => onUnregister(model.name)}
                    title="Unregister model"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className={TEXT_XS_MUTED}>No models registered yet.</p>
      )}

      <p className={TEXT_XS_MUTED}>
        Register .gguf model files to use with the local provider.
        Models can be loaded on demand or pre-loaded for faster inference.
      </p>
    </div>
  )
}
