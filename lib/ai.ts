import "server-only";

/**
 * AI provider (Groq, OpenAI-compatible Chat Completions API).
 * To switch providers, change BASE_URL / MODEL / the env var, or reimplement
 * `generateJson` — the rest of the app only depends on this function.
 */
const BASE_URL = "https://api.groq.com/openai/v1";
const MODEL = "openai/gpt-oss-120b";

/** The provider is rate limiting us (HTTP 429). */
export class AiRateLimitError extends Error {}

export async function generateJson(
  system: string,
  user: string,
  { maxTokens = 1500 }: { maxTokens?: number } = {},
): Promise<unknown> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY não configurada");

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.9,
      max_completion_tokens: maxTokens,
      // gpt-oss is a reasoning model: keep thinking short and out of the response.
      reasoning_effort: "low",
      include_reasoning: false,
    }),
    cache: "no-store",
  });

  if (res.status === 429) throw new AiRateLimitError("AI provider rate limited");
  if (!res.ok) {
    throw new Error(`AI provider HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const content: unknown = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("AI provider returned no content");
  return JSON.parse(content);
}
