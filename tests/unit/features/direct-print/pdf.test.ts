import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { fetchPdf } from '../../../../src/features/direct-print/pdf'
import type { PdfRequest } from '../../../../src/features/direct-print/request'

const REQUEST: PdfRequest = { url: '/api/invoicing/invoice/00000000-0000-0000-0000-000000000000/pdf', init: { credentials: 'include' } }
const PDF_BYTES = '%PDF-1.4'
const PDF_TYPE = { 'content-type': 'application/pdf' }
const HTML_TYPE = { 'content-type': 'text/html' }
const PDF_TYPE_WITH_PARAMETERS = { 'content-type': 'Application/PDF; charset=binary' }
const PDF_LIKE_TYPE = { 'content-type': 'application/pdfx' }
const TWO_TYPES: HeadersInit = [['content-type', 'application/pdf'], ['content-type', 'text/html']]
const UNAUTHORISED = 401
const OFFLINE = new Error('offline')
const LIMIT_MS = 30000
const LIMIT_BYTES = 10485760
const MEBIBYTE = 1048576

// Makes the page's fetch answer with the response, or fail with the error
function answerWith(answer: Response | Error): Mock<typeof fetch> {
  const fake = vi.fn<typeof fetch>(() => (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)))

  vi.stubGlobal('fetch', fake)

  return fake
}

// Makes the page's fetch wait until its signal aborts, as the browser's does when the server never answers; like the
// browser's, it fails at once on a signal that has already aborted
function answerNever(): Mock<typeof fetch> {
  const fake = vi.fn<typeof fetch>((_url, init) => new Promise((_resolve, reject) => {
    const fail = (): void => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }

    init?.signal?.addEventListener('abort', fail)

    if (init?.signal?.aborted) {
      fail()
    }
  }))

  vi.stubGlobal('fetch', fake)

  return fake
}

// Makes the page's fetch answer with a PDF's headers and then send no bytes; like the browser's, the body fails once
// the request's signal aborts. reading settles when the body is first read
function answerThenStall(): { fake: Mock<typeof fetch>, reading: Promise<void> } {
  let markReading = (): void => undefined
  const reading = new Promise<void>((resolve) => {
    markReading = resolve
  })
  const fake = vi.fn<typeof fetch>((_url, init) => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        init?.signal?.addEventListener('abort', () => {
          controller.error(new DOMException('The operation was aborted.', 'AbortError'))
        })
      },
      pull() {
        markReading()
      },
    }, { highWaterMark: 0 })

    return Promise.resolve(new Response(body, { headers: PDF_TYPE }))
  })

  vi.stubGlobal('fetch', fake)

  return { fake, reading }
}

// The signal the page's fetch was given
function signalOf(fake: Mock<typeof fetch>): AbortSignal | null | undefined {
  const [, init] = fake.mock.calls[0]

  return init?.signal
}

// A PDF answer without a declared length, streamed in chunks of a mebibyte; cancelled tells whether its reader stopped
function streamedPdf(mebibytes: number): { response: Response, cancelled: () => boolean } {
  let sent = 0
  let isCancelled = false
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent === mebibytes) {
        controller.close()

        return
      }

      sent += 1
      controller.enqueue(new Uint8Array(MEBIBYTE))
    },
    cancel() {
      isCancelled = true
    },
  })

  return { response: new Response(body, { headers: PDF_TYPE }), cancelled: () => isCancelled }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('fetchPdf, the request', () => {
  it('gives the bytes of a PDF answer and passes the request on', async () => {
    const fake = answerWith(new Response(PDF_BYTES, { headers: PDF_TYPE }))
    const pdf = await fetchPdf(REQUEST, new AbortController().signal)

    expect(await pdf?.text()).toBe(PDF_BYTES)
    expect(fake).toHaveBeenCalledWith(REQUEST.url, { ...REQUEST.init, signal: expect.any(AbortSignal) })
  })

  it('stops the request when the caller stops', async () => {
    const fake = answerNever()
    const caller = new AbortController()
    const pending = fetchPdf(REQUEST, caller.signal)

    caller.abort()

    expect(signalOf(fake)?.aborted).toBe(true)
    expect(await pending).toBeNull()
  })

  it('gives null at once, with the request stopped, for a caller that has already stopped', async () => {
    const fake = answerNever()
    const caller = new AbortController()

    caller.abort()

    expect(await fetchPdf(REQUEST, caller.signal)).toBeNull()
    expect(signalOf(fake)?.aborted).toBe(true)
  })

  it('gives null when Xero has not answered within thirty seconds', async () => {
    vi.useFakeTimers()

    const fake = answerNever()
    const pending = fetchPdf(REQUEST, new AbortController().signal)

    await vi.advanceTimersByTimeAsync(LIMIT_MS - 1)

    expect(signalOf(fake)?.aborted).toBe(false)

    await vi.advanceTimersByTimeAsync(1)

    expect(signalOf(fake)?.aborted).toBe(true)
    expect(await pending).toBeNull()
  })

  it('gives null when the body has not arrived within thirty seconds', async () => {
    vi.useFakeTimers()

    const { fake, reading } = answerThenStall()
    const pending = fetchPdf(REQUEST, new AbortController().signal)

    await reading
    await vi.advanceTimersByTimeAsync(LIMIT_MS)

    expect(signalOf(fake)?.aborted).toBe(true)
    expect(await pending).toBeNull()
  })

  it('stops the request when the caller stops while the body is arriving', async () => {
    const { fake, reading } = answerThenStall()
    const caller = new AbortController()
    const pending = fetchPdf(REQUEST, caller.signal)

    await reading
    caller.abort()

    expect(signalOf(fake)?.aborted).toBe(true)
    expect(await pending).toBeNull()
  })

  it('leaves the request alone when the caller stops after the answer is in', async () => {
    const fake = answerWith(new Response(PDF_BYTES, { headers: PDF_TYPE }))
    const caller = new AbortController()

    await fetchPdf(REQUEST, caller.signal)
    caller.abort()

    expect(signalOf(fake)?.aborted).toBe(false)
  })

  it('leaves no timer running once the answer is in', async () => {
    vi.useFakeTimers()
    answerWith(new Response(PDF_BYTES, { headers: PDF_TYPE }))

    await fetchPdf(REQUEST, new AbortController().signal)

    expect(vi.getTimerCount()).toBe(0)
  })

  it('gives null when the request fails', async () => {
    answerWith(OFFLINE)

    expect(await fetchPdf(REQUEST, new AbortController().signal)).toBeNull()
  })
})

describe('fetchPdf, the answer', () => {
  it('gives null, without reading the body, for a declared length over ten mebibytes', async () => {
    const response = new Response(PDF_BYTES, { headers: { ...PDF_TYPE, 'content-length': String(LIMIT_BYTES + 1) } })

    answerWith(response)

    expect(await fetchPdf(REQUEST, new AbortController().signal)).toBeNull()
    expect(response.bodyUsed).toBe(false)
  })

  it('gives null and stops reading once the body passes ten mebibytes', async () => {
    const { response, cancelled } = streamedPdf(20)

    answerWith(response)

    expect(await fetchPdf(REQUEST, new AbortController().signal)).toBeNull()
    expect(cancelled()).toBe(true)
  })

  it('gives an empty PDF for a PDF answer without a body', async () => {
    answerWith(new Response(null, { headers: PDF_TYPE }))

    const pdf = await fetchPdf(REQUEST, new AbortController().signal)

    expect(pdf?.size).toBe(0)
    expect(pdf?.type).toBe('application/pdf')
  })

  it('gives a PDF of exactly ten mebibytes, declared and read', async () => {
    const declared = { ...PDF_TYPE, 'content-length': String(LIMIT_BYTES) }

    answerWith(new Response(streamedPdf(10).response.body, { headers: declared }))

    const pdf = await fetchPdf(REQUEST, new AbortController().signal)

    expect(pdf?.size).toBe(LIMIT_BYTES)
  })

  it('types the bytes as a PDF, whatever case and parameters the answer\'s type has', async () => {
    answerWith(new Response(PDF_BYTES, { headers: PDF_TYPE_WITH_PARAMETERS }))

    const pdf = await fetchPdf(REQUEST, new AbortController().signal)

    expect(pdf?.type).toBe('application/pdf')
    expect(await pdf?.text()).toBe(PDF_BYTES)
  })

  it('gives null for a type that only begins like a PDF\'s and for an answer with two types', async () => {
    answerWith(new Response(PDF_BYTES, { headers: PDF_LIKE_TYPE }))

    const pdfLike = await fetchPdf(REQUEST, new AbortController().signal)

    answerWith(new Response(PDF_BYTES, { headers: TWO_TYPES }))

    expect(pdfLike).toBeNull()
    expect(await fetchPdf(REQUEST, new AbortController().signal)).toBeNull()
  })

  it('gives null for an error status', async () => {
    answerWith(new Response(PDF_BYTES, { status: UNAUTHORISED, headers: PDF_TYPE }))

    expect(await fetchPdf(REQUEST, new AbortController().signal)).toBeNull()
  })

  it('gives null for an answer that is not a PDF', async () => {
    answerWith(new Response(PDF_BYTES, { headers: HTML_TYPE }))

    expect(await fetchPdf(REQUEST, new AbortController().signal)).toBeNull()
  })
})
