import { readJSON, writeJSON } from '../composables/useStorage'

export interface Quote {
  text: string
  source: string
  uuid: string
}

const fallbackQuote: Quote = {
  text: '花无人戴，酒无人劝，醉也无人管。',
  source: '青玉案·年年社日停针线',
  uuid: '',
}

function clean(value: unknown) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
}

function parse(data: unknown): Quote | null {
  if (!data || typeof data !== 'object') return null
  const raw = data as Record<string, unknown>
  const text = clean(raw.hitokoto)
  const source = clean(raw.from) || clean(raw.from_who)
  if (!text || text.length > 80 || !source || source.length > 120) return null
  return { text, source, uuid: clean(raw.uuid) }
}

export function initialQuote() {
  const saved = readJSON<{ data: unknown; time: number } | null>('hitokoto', null)
  const cached = parse(saved?.data)
  const age = Date.now() - (saved?.time ?? 0)
  return { quote: cached ?? fallbackQuote, fresh: !!cached && age >= 0 && age < 60_000 }
}

export async function loadQuote(signal: AbortSignal): Promise<Quote | null> {
  try {
    const response = await fetch('https://v1.hitokoto.cn/?c=i&min_length=8&max_length=16', {
      signal, referrerPolicy: 'no-referrer',
    })
    if (response.ok) {
      const data: unknown = await response.json()
      const quote = parse(data)
      if (quote && !signal.aborted) {
        writeJSON('hitokoto', {
          time: Date.now(),
          data: { hitokoto: quote.text, from: quote.source, uuid: quote.uuid },
        })
        return quote
      }
    }
  } catch {
    // 断网、超时和返回非 JSON 时都不打断起始页的使用。
  }
  return null
}
