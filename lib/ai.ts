import "server-only";

/**
 * AI provider (Groq, OpenAI-compatible Chat Completions API).
 * Two roles, each with its own model: the generator writes the roast
 * (GROQ_MODEL) and the reviewer fact-checks it (GROQ_REVIEW_MODEL).
 * To switch providers, change BASE_URL and the env vars, or reimplement
 * `generateJson`: the rest of the app only uses it.
 */
const BASE_URL = "https://api.groq.com/openai/v1";

export type AiRole = "generator" | "reviewer";

const ROLES: Record<AiRole, { env: string; fallback: string; effort: string }> = {
  generator: { env: "GROQ_MODEL", fallback: "qwen/qwen3.8-27b", effort: "low" },
  // Fact-checking needs more care than joke writing.
  reviewer: { env: "GROQ_REVIEW_MODEL", fallback: "openai/gpt-oss-120b", effort: "medium" },
};

/** gpt-oss models reason before answering: set the effort and keep it out of the response. */
function reasoningParams(model: string, effort: string) {
  return model.startsWith("openai/gpt-oss")
    ? { reasoning_effort: effort, include_reasoning: false }
    : {};
}

/** The provider is rate limiting us (HTTP 429). */
export class AiRateLimitError extends Error {}

/** The model answered with something that is not valid JSON. */
class InvalidJsonError extends Error {}

type Options = { role: AiRole; temperature: number; maxTokens?: number };

export async function generateJson(
  system: string,
  user: string,
  options: Options,
): Promise<unknown> {
  try {
    return await request(system, user, options);
  } catch (err) {
    // Some models occasionally ignore JSON mode; one retry usually fixes it.
    if (err instanceof InvalidJsonError) {
      console.warn(`[ai] ${err.message}, tentando de novo`);
      return request(system, user, options);
    }
    throw err;
  }
}

async function request(
  system: string,
  user: string,
  { role, temperature, maxTokens = 1500 }: Options,
): Promise<unknown> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY não configurada");
  const config = ROLES[role];
  const model = process.env[config.env] || config.fallback;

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
      temperature,
      max_completion_tokens: maxTokens,
      ...reasoningParams(model, config.effort),
    }),
    cache: "no-store",
  });

  if (res.status === 429) throw new AiRateLimitError("AI provider rate limited");
  if (!res.ok) {
    const body = await res.text();
    if (body.includes("json_validate_failed")) {
      throw new InvalidJsonError(`${model} returned invalid JSON`);
    }
    throw new Error(`AI provider HTTP ${res.status}: ${body}`);
  }

  const data = await res.json();
  const usage = data?.usage;
  if (usage) {
    console.info(
      `[ai] ${role} ${model} tokens: ${usage.prompt_tokens} entrada + ${usage.completion_tokens} saída`,
    );
  }
  const content: unknown = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("AI provider returned no content");
  try {
    return JSON.parse(content);
  } catch {
    throw new InvalidJsonError(`${model} returned invalid JSON`);
  }
}
