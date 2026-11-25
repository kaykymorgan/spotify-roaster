import "server-only";

/**
 * AI provider (Groq, OpenAI-compatible Chat Completions API).
 * The model comes from GROQ_MODEL. To switch providers, change BASE_URL and the
 * env vars, or reimplement `generateJson`: the rest of the app only uses it.
 */
const BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

/** gpt-oss models reason before answering: keep it short and out of the response. */
function reasoningParams(model: string) {
  return model.startsWith("openai/gpt-oss")
    ? { reasoning_effort: "low", include_reasoning: false }
    : {};
}

/** The provider is rate limiting us (HTTP 429). */
export class AiRateLimitError extends Error {}

export async function generateJson(
  system: string,
  user: string,
  { maxTokens = 1500 }: { maxTokens?: number } = {},
): Promise<unknown> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY não configurada");
  const model = process.env.GROQ_MODEL || DEFAULT_MODEL;

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.9,
      max_completion_tokens: maxTokens,
      ...reasoningParams(model),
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
