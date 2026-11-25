import type { ErrorRequestHandler, RequestHandler } from 'express'
import { z } from 'zod'

/** Error with a safe, user-facing message (Turkish) and an HTTP status */
export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message)
  }
}

export const notFound = () => new HttpError(404, 'Kayıt bulunamadı.')

/** Validates input with Zod; on failure returns field errors (no stack traces) */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data)
  if (r.success) return r.data
  const fields: Record<string, string> = {}
  for (const i of r.error.issues) {
    const k = String(i.path[0] ?? '_')
    fields[k] ??= i.message
  }
  throw new HttpError(400, 'Gönderilen bilgiler geçersiz.', fields)
}

export const apiNotFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Bulunamadı.' })
}

/** Never leaks internals: unknown errors become a generic 500 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, fields: err.fields })
    return
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'İstek çok büyük.' })
    return
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Geçersiz istek gövdesi.' })
    return
  }
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.path}`, err)
  res.status(500).json({ error: 'Beklenmeyen bir hata oluştu.' })
}
