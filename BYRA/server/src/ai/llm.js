/**
 * Thin client for any OpenAI-compatible Chat Completions endpoint.
 * No SDK dependency — plain fetch, so it also works with Groq, OpenRouter,
 * Ollama, LM Studio, etc. via OPENAI_BASE_URL.
 */
import { config } from '../config.js';

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${config.ai.apiKey}`,
  };
}

async function post(body, signal) {
  const res = await fetch(`${config.ai.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ model: config.ai.model, ...body }),
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`AI provider error ${res.status}: ${text.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return res;
}

/** Ask the model for a JSON object. Returns the parsed object. */
export async function completeJSON({ system, user, temperature = 0.7, maxTokens = 4000 }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  try {
    const res = await post({
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
    }, controller.signal);
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content ?? '';
    return parseLooseJSON(content);
  } finally {
    clearTimeout(timer);
  }
}

/** Stream a chat reply. Calls onToken for every text delta. Returns full text. */
export async function streamChat({ messages, temperature = 0.7, onToken, signal }) {
  const res = await post({ messages, temperature, stream: true }, signal);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === '[DONE]') return full;
      try {
        const delta = JSON.parse(payload).choices?.[0]?.delta?.content;
        if (delta) { full += delta; onToken(delta); }
      } catch { /* partial line — ignore */ }
    }
  }
  return full;
}

/** Models sometimes wrap JSON in prose or code fences — be forgiving. */
export function parseLooseJSON(text) {
  try { return JSON.parse(text); } catch { /* fall through */ }
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) { try { return JSON.parse(fenced[1]); } catch { /* fall through */ } }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) return JSON.parse(text.slice(start, end + 1));
  throw new Error('AI response was not valid JSON');
}
