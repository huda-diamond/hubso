// The model: the "brain" of the agent. We call Claude directly through Anthropic.
import { anthropic } from "@ai-sdk/anthropic";

// The Anthropic provider reads the key from ANTHROPIC_API_KEY by itself.
// The model name comes from ANTHROPIC_MODEL in .env.local (the academy key uses Claude Haiku 5.5).
export const modelId = process.env.ANTHROPIC_MODEL || process.env.MODEL || "claude-haiku-5-5";
export const model = anthropic(modelId);

// The server-side fallback (if a safety check declines a request) exists only on some models.
// Claude Haiku 5.5 does not have it, so we only turn it on where it exists.
export const hasServerFallback = /^claude-(fable|mythos|opus-5|sonnet-5-5)/.test(modelId);
