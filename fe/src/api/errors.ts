export type AppErrorKind = "api" | "runtime"

export class AppError extends Error {
  kind: AppErrorKind
  status?: number

  constructor(kind: AppErrorKind, message: string, status?: number) {
    super(message)
    this.kind = kind
    this.status = status
  }

  static api(status: number, detail: string): AppError {
    const message = detail || `Request failed with ${status}`
    return new AppError("api", message, status)
  }

  static runtime(message: string): AppError {
    return new AppError("runtime", message)
  }

  static fromUnknown(error: unknown, fallback = "Unexpected error"): AppError {
    if (error instanceof AppError) {
      return error
    }
    if (error instanceof Error) {
      return AppError.runtime(error.message)
    }
    if (typeof error === "string" && error.trim()) {
      return AppError.runtime(error)
    }
    return AppError.runtime(fallback)
  }
}
