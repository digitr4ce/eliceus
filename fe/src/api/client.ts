import { AppError } from "./errors"

export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...init,
  })

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? ""
    let detail = ""
    if (contentType.includes("application/json")) {
      try {
        const data = await response.json()
        if (data && typeof data.detail === "string") {
          detail = data.detail
        } else {
          detail = JSON.stringify(data)
        }
      } catch {
        detail = ""
      }
    } else {
      detail = await response.text()
    }
    throw AppError.api(response.status, detail)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}
