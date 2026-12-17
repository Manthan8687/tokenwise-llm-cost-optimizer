import type { Model } from "./types";

// TOKENWISE — MODEL PRICING DATABASE
// Pricing reviewed: December 17, 2026
// All prices are in USD per 1 million tokens.
//
// These are standard text-token estimates.
// Quality tiers are TokenWise classifications,
// not official provider quality guarantees.
//
// Cache writes, storage, long-context surcharges,
// taxes and additional tool charges are excluded.

export const PRICING_LAST_UPDATED = "2026-12-17";

export const MODELS: Model[] = [
  // ==========================================
  // OPENAI
  // ==========================================

  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "OpenAI",
    input: 8,
    output: 40,
    cachedInput: 0.4,
    batchDiscount: 0.5,
    tier: "frontier",
    source: "Official OpenAI standard short-context pricing",
    sourceUrl:
      "https://developers.openai.com/api/docs/models/gpt-6.3-astra",
  },

  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "OpenAI",
    input: 2,
    output: 10,
    cachedInput: 0.1,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official OpenAI standard short-context pricing",
    sourceUrl:
      "https://developers.openai.com/api/docs/models/gpt-6.2-sol",
  },

  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "OpenAI",
    input: 0.1,
    output: 0.5,
    cachedInput: 0.01,
    batchDiscount: 0.5,
    tier: "efficient",
    source: "Official OpenAI pricing",
    sourceUrl:
      "https://developers.openai.com/api/docs/models/gpt-6-luna",
  },

  {
    id: "gpt-4.1",
    name: "GPT-4.1 (Legacy)",
    provider: "OpenAI",
    input: 2,
    output: 8,
    cachedInput: 0.5,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official OpenAI pricing — deprecated model",
    sourceUrl:
      "https://developers.openai.com/api/docs/models/gpt-4.1",
  },

  {
    id: "gpt-4.1-mini",
    name: "GPT-4.1 Mini (Legacy)",
    provider: "OpenAI",
    input: 0.4,
    output: 1.6,
    cachedInput: 0.1,
    batchDiscount: 0.5,
    tier: "efficient",
    source: "Official OpenAI pricing — deprecated model",
    sourceUrl:
      "https://developers.openai.com/api/docs/pricing",
  },

  {
    id: "gpt-5.4-mini",
    name: "GPT-5.4 Mini",
    provider: "OpenAI",
    input: 0.75,
    output: 4.5,
    cachedInput: 0.075,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official OpenAI standard pricing",
    sourceUrl:
      "https://developers.openai.com/api/docs/pricing",
  },

  // ==========================================
  // ANTHROPIC
  // ==========================================

  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "Anthropic",
    input: 8,
    output: 40,
    cachedInput: 0.2,
    batchDiscount: 0.5,
    tier: "frontier",
    source: "Official Anthropic pricing",
    sourceUrl:
      "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "Anthropic",
    input: 2,
    output: 10,
    cachedInput: 0.1,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official Anthropic pricing",
    sourceUrl:
      "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "Anthropic",
    input: 0.1,
    output: 0.5,
    cachedInput: 0.01,
    batchDiscount: 0.5,
    tier: "efficient",
    source: "Official Anthropic pricing — up to 100K input tokens",
    sourceUrl:
      "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  // ==========================================
  // GOOGLE
  // ==========================================

  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "Google",
    input: 4,
    output: 20,
    cachedInput: 0.2,
    batchDiscount: 0.5,
    tier: "frontier",
    source: "Official Google Gemini API pricing",
    sourceUrl:
      "https://aistudio.google.com/docs/pricing",
  },

  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    provider: "Google",
    input: 3,
    output: 15,
    cachedInput: 0.15,
    batchDiscount: 0.5,
    tier: "frontier",
    source: "Official Google Gemini API pricing",
    sourceUrl:
      "https://aistudio.google.com/docs/pricing",
  },

  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "Google",
    input: 1.5,
    output: 7.5,
    cachedInput: 0.075,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official Google Gemini API pricing",
    sourceUrl:
      "https://aistudio.google.com/docs/pricing",
  },

  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "Google",
    input: 0.3,
    output: 2.5,
    cachedInput: 0.03,
    batchDiscount: 0.5,
    tier: "efficient",
    source: "Official Google pricing — cache storage excluded",
    sourceUrl:
      "https://aistudio.google.com/docs/pricing",
  },

  // ==========================================
  // MISTRAL
  // ==========================================

  {
    id: "mistral-large-4-0",
    name: "Mistral Large 4",
    provider: "Mistral",
    input: 0.7,
    output: 2.1,
    cachedInput: 0.07,
    batchDiscount: 0.5,
    tier: "frontier",
    source: "Official Mistral pricing",
    sourceUrl:
      "https://docs.mistral.ai/inference/pricing",
  },

  {
    id: "mistral-small-2603",
    name: "Mistral Small 4",
    provider: "Mistral",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.015,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official Mistral pricing",
    sourceUrl:
      "https://docs.mistral.ai/inference/pricing",
  },

  {
    id: "ministral-3b-2512",
    name: "Ministral 3 3B",
    provider: "Mistral",
    input: 0.1,
    output: 0.1,
    cachedInput: 0.01,
    batchDiscount: 0.5,
    tier: "efficient",
    source: "Official Mistral pricing",
    sourceUrl:
      "https://docs.mistral.ai/inference/pricing",
  },

  // ==========================================
  // DEEPSEEK
  // Conservative peak-hour pricing
  // ==========================================

  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "DeepSeek",
    input: 1.32,
    output: 3.96,
    cachedInput: 0.044,
    batchDiscount: 0,
    tier: "frontier",
    source: "Official DeepSeek peak-hour pricing",
    sourceUrl:
      "https://api-docs.deepseek.com/quick_start/pricing/",
  },

  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "DeepSeek",
    input: 0.3,
    output: 1.2,
    cachedInput: 0.006,
    batchDiscount: 0,
    tier: "balanced",
    source: "Official DeepSeek peak-hour pricing",
    sourceUrl:
      "https://api-docs.deepseek.com/quick_start/pricing/",
  },

  // ==========================================
  // GROQ
  // Batch and caching discounts do not stack.
  // ==========================================

  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B on Groq",
    provider: "Groq",
    input: 0.33,
    output: 0.71,
    cachedInput: 0.17,
    batchDiscount: 0.5,
    tier: "balanced",
    source: "Official Groq model pricing",
    sourceUrl:
      "https://console.groq.com/docs/model/openai/gpt-oss-120b",
  },

  {
    id: "openai/gpt-oss-20b",
    name: "GPT-OSS 20B on Groq",
    provider: "Groq",
    input: 0.17,
    output: 0.36,
    cachedInput: 0.09,
    batchDiscount: 0.5,
    tier: "efficient",
    source: "Official Groq model pricing",
    sourceUrl:
      "https://console.groq.com/docs/model/openai/gpt-oss-20b",
  },
];

// ==========================================
// AVAILABLE PROVIDERS
// ==========================================

export const providers = [
  ...new Set(MODELS.map((model) => model.provider)),
];

// ==========================================
// DEFAULT MODEL
// ==========================================

export const defaultModel = MODELS[0];

// ==========================================
// LEGACY MODEL IDENTIFIER COMPATIBILITY
// ==========================================

export const MODEL_ALIASES: Record<string, string> = {
  "claude-fable-5.2": "claude-fable-5-2",
  "claude-sonnet-5.5": "claude-sonnet-5-5",
  "claude-haiku-5.5": "claude-haiku-5-5",

  "mistral-large-4": "mistral-large-4-0",
  "mistral-small-4": "mistral-small-2603",
  "ministral-3b": "ministral-3b-2512",

  "deepseek-v4-flash": "deepseek-flash",

  "gpt-oss-120b": "openai/gpt-oss-120b",
  "gpt-oss-20b": "openai/gpt-oss-20b",
};

// ==========================================
// MODEL LOOKUP
// ==========================================

export function resolveModelId(modelId: string): string {
  const normalized = modelId.trim().toLowerCase();

  return MODEL_ALIASES[normalized] ?? normalized;
}

export function findModel(modelId: string): Model | undefined {
  const resolvedId = resolveModelId(modelId);

  return MODELS.find((model) => model.id === resolvedId);
}