import type { PdfRequest } from './request'

const PDF_TYPE = 'application/pdf'
const TYPE_HEADER = 'content-type'
const LENGTH_HEADER = 'content-length'
const PARAMETERS_START = ';'
const ABORT_EVENT = 'abort'
// An invoice's PDF is a few pages of text and a logo, well under a mebibyte; ten leave room for a long invoice and
// still stop an answer that is no invoice before it fills the tab's memory
const MAX_PDF_BYTES = 10 * 1024 * 1024
// Xero renders the PDF when asked, so a slow answer can still be a good one; past half a minute the busy button gives
// way to the notice that points to Xero's own Print PDF, which the user can still use
const PDF_TIMEOUT_MS = 30000
// The bytes are always typed as a PDF, so the frame and the new tab never show them as anything else
const AS_PDF: BlobPropertyBag = { type: PDF_TYPE }

// The answer's media type in lower case, without parameters; two types joined by a comma are not a PDF's
function mediaTypeOf(response: Response): string {
  return (response.headers.get(TYPE_HEADER) ?? '').split(PARAMETERS_START)[0].trim().toLowerCase()
}

function isPdf(response: Response): boolean {
  return response.ok && mediaTypeOf(response) === PDF_TYPE
}

// The caller's signal joined with the time limit, and the function that clears both once the work is done.
// AbortSignal.any would do it, but only from Chrome 116, past the manifest's minimum
function withTimeLimit(signal: AbortSignal): [AbortSignal, () => void] {
  const controller = new AbortController()
  const abort = (): void => {
    controller.abort()
  }
  const timer = setTimeout(abort, PDF_TIMEOUT_MS)

  signal.addEventListener(ABORT_EVENT, abort)

  if (signal.aborted) {
    abort()
  }

  return [controller.signal, () => {
    clearTimeout(timer)
    signal.removeEventListener(ABORT_EVENT, abort)
  }]
}

// The body's bytes typed as a PDF; null when its declared length, or what has arrived of it, passes the limit
async function limitedPdf(response: Response): Promise<Blob | null> {
  if (Number(response.headers.get(LENGTH_HEADER)) > MAX_PDF_BYTES) {
    return null
  }

  if (!response.body) {
    return new Blob([], AS_PDF)
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0

  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength

    if (size > MAX_PDF_BYTES) {
      await reader.cancel()

      return null
    }

    chunks.push(read.value)
  }

  return new Blob(chunks, AS_PDF)
}

// Asks Xero for the invoice's PDF and gives its bytes, typed as a PDF; null for an error status, an answer that is not
// exactly a PDF or is too large, a failed request, an aborted one and one that runs out of time
export async function fetchPdf(request: PdfRequest, signal: AbortSignal): Promise<Blob | null> {
  const [limited, release] = withTimeLimit(signal)

  try {
    const response = await fetch(request.url, { ...request.init, signal: limited })

    return isPdf(response) ? await limitedPdf(response) : null
  } catch {
    return null
  } finally {
    release()
  }
}
