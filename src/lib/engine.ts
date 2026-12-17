import { MODELS, findModel } from "./models";

import type {
  Workload,
  Model,
  LineResult,
  Report,
} from "./types";

// ==========================================
// MOBILE-COMPATIBLE REPORT ID
// ==========================================

function createReportId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);

  crypto.getRandomValues(bytes);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

// ==========================================
// NUMERIC VALIDATION
// ==========================================

function nonNegative(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, value);
}

function clampShare(value: number): number {
  return Math.min(1, nonNegative(value));
}

function percentage(value: number): number {
  return clampShare(value / 100);
}

const perMillion = (
  tokens: number,
  price: number
): number => (tokens / 1_000_000) * price;

// ==========================================
// MODEL QUALITY POLICY
// ==========================================

const QUALITY_RANK: Record<Model["tier"], number> = {
  efficient: 1,
  balanced: 2,
  frontier: 3,
};

const REQUIRED_QUALITY: Record<
  Workload["quality"],
  number
> = {
  cheapest: 1,
  balanced: 2,
  frontier: 3,
};

function meetsQuality(
  model: Model,
  workload: Workload
): boolean {
  return (
    QUALITY_RANK[model.tier] >=
    REQUIRED_QUALITY[workload.quality]
  );
}

// Legacy models remain available for calculating
// existing costs but are not new recommendations.

const LEGACY_MODELS = new Set([
  "gpt-4.1",
  "gpt-4.1-mini",
]);

// ==========================================
// MODEL-SPECIFIC TOKEN PRICING
// ==========================================

function getRates(w: Workload, m: Model) {
  let input = m.input;
  let output = m.output;
  let cachedInput = m.cachedInput ?? m.input;

  const inputTokens = nonNegative(w.inputTokens);

  // OpenAI long-context pricing
  if (
    (
      m.id === "gpt-6.3-astra" ||
      m.id === "gpt-6.2-sol"
    ) &&
    inputTokens > 272_000
  ) {
    input *= 2;
    output *= 1.5;
    cachedInput *= 2;
  }

  // Claude Haiku long-context pricing
  if (
    m.id === "claude-haiku-5-5" &&
    inputTokens > 100_000
  ) {
    input *= 5;
    output *= 5;
    cachedInput *= 5;
  }

  return {
    input,
    output,
    cachedInput,
  };
}

// ==========================================
// CACHE ELIGIBILITY
// ==========================================

function getCacheShare(
  w: Workload,
  m: Model
): number {
  if (m.cachedInput === undefined) {
    return 0;
  }

  const share = percentage(w.repeatedPrefix);

  const repeatedTokens =
    nonNegative(w.inputTokens) * share;

  // Minimum shared prefix for listed OpenAI models
  if (
    m.provider === "OpenAI" &&
    repeatedTokens < 1024
  ) {
    return 0;
  }

  // Minimum shared prefix for listed Claude models
  if (
    m.provider === "Anthropic" &&
    repeatedTokens < 512
  ) {
    return 0;
  }

  // Potential cache-hit share, not guaranteed hits
  return share;
}

// ==========================================
// BATCH AND CACHING COMPATIBILITY
// ==========================================

function supportsCombinedDiscounts(
  model: Model
): boolean {
  return (
    model.provider === "OpenAI" ||
    model.provider === "Anthropic" ||
    model.provider === "Google"
  );
}

// ==========================================
// CALCULATE MODEL COST
// ==========================================

export function modelCost(
  w: Workload,
  m: Model,
  cacheShare = 0,
  batchShare = 0
): number {
  const requests = nonNegative(w.requests);

  const inputTokens =
    requests * nonNegative(w.inputTokens);

  const outputTokens =
    requests * nonNegative(w.outputTokens);

  const rates = getRates(w, m);

  const cache =
    m.cachedInput === undefined
      ? 0
      : clampShare(cacheShare);

  const batch = clampShare(batchShare);

  const batchDiscount = clampShare(
    m.batchDiscount ?? 0
  );

  const cachedTokens = inputTokens * cache;

  const normalTokens =
    inputTokens - cachedTokens;

  // Standard cost without optimization
  const standardCost =
    perMillion(inputTokens, rates.input) +
    perMillion(outputTokens, rates.output);

  // Cost after eligible cache reads
  const cachedCost =
    perMillion(normalTokens, rates.input) +
    perMillion(
      cachedTokens,
      rates.cachedInput
    ) +
    perMillion(outputTokens, rates.output);

  // No batch optimization available
  if (batch === 0 || batchDiscount === 0) {
    return Math.max(0, cachedCost);
  }

  // Providers allowing both discounts
  if (supportsCombinedDiscounts(m)) {
    const cost =
      cachedCost *
      (1 - batch * batchDiscount);

    return Math.max(0, cost);
  }

  // Groq does not stack batch and cache discounts.
  // Other unconfirmed combinations are treated
  // conservatively using separate request groups.

  const synchronousCost =
    cachedCost * (1 - batch);

  const batchedCost =
    standardCost *
    batch *
    (1 - batchDiscount);

  return Math.max(
    0,
    synchronousCost + batchedCost
  );
}

// ==========================================
// BUILD AN OPTIMIZATION PLAN
// ==========================================

function buildPlan(
  w: Workload,
  model: Model
) {
  const base = modelCost(w, model);

  const cacheShare = getCacheShare(w, model);

  const batchShare =
    percentage(w.batchShare);

  const withCache = modelCost(
    w,
    model,
    cacheShare,
    0
  );

  const withBatch = modelCost(
    w,
    model,
    cacheShare,
    batchShare
  );

  // Never apply batch processing if it increases
  // the already optimized cost.

  const useBatch = withBatch <= withCache;

  const optimized = Math.min(
    base,
    withCache,
    withBatch
  );

  let caching = Math.max(
    0,
    base - withCache
  );

  // When cache and batch cannot stack,
  // allocate cache savings only to synchronous
  // requests.

  if (
    useBatch &&
    batchShare > 0 &&
    (model.batchDiscount ?? 0) > 0 &&
    !supportsCombinedDiscounts(model)
  ) {
    caching *= 1 - batchShare;
  }

  const batch = Math.max(
    0,
    base - caching - optimized
  );

  return {
    model,
    base,
    optimized,
    caching,
    batch,
  };
}

// ==========================================
// CALCULATE INDIVIDUAL WORKLOAD
// ==========================================

export function calculateLine(
  w: Workload
): LineResult & {
  qualityMet: boolean;
  warning?: string;
} {
  // Supports updated and legacy model IDs.
  const currentModel = findModel(w.modelId);

  // Do not silently calculate an unknown model
  // using another model's price.

  if (!currentModel) {
    throw new Error(
      `Unknown model: ${w.modelId}. Please select a supported model.`
    );
  }

  const workload: Workload = {
    ...w,

    provider: currentModel.provider,
    modelId: currentModel.id,

    requests: nonNegative(w.requests),

    inputTokens: nonNegative(w.inputTokens),

    outputTokens: nonNegative(w.outputTokens),

    repeatedPrefix:
      percentage(w.repeatedPrefix) * 100,

    batchShare:
      percentage(w.batchShare) * 100,
  };

  // Current monthly cost before optimization
  const current = modelCost(
    workload,
    currentModel
  );

  // Include the current model as an option.
  // A provider switch is not mandatory.

  const candidates = MODELS.filter(
    (model) => {
      if (!meetsQuality(model, workload)) {
        return false;
      }

      if (
        LEGACY_MODELS.has(model.id) &&
        model.id !== currentModel.id
      ) {
        return false;
      }

      return true;
    }
  )
    .map(
      (model) => buildPlan(workload, model)
    )
    // Avoid models with a higher base cost.
    .filter(
      (plan) => plan.base <= current
    )
    .sort((a, b) => {
      const difference =
        a.optimized - b.optimized;

      if (Math.abs(difference) > 0.00000001) {
        return difference;
      }

      // Prefer retaining the current model
      // when estimated costs are equal.

      if (a.model.id === currentModel.id) {
        return -1;
      }

      if (b.model.id === currentModel.id) {
        return 1;
      }

      return a.base - b.base;
    });

  // No affordable model meets the requested tier.
  // Retain the baseline without claiming savings.

  if (candidates.length === 0) {
    return {
      workload,
      current,

      chosen: currentModel,

      optimized: current,

      downgrade: 0,
      caching: 0,
      batch: 0,
      routing: 0,
      capacity: 0,

      top: [currentModel],

      qualityMet: false,

      warning:
        "No model meets the requested quality tier within the current budget.",
    };
  }

  const best = candidates[0];

  const chosen = best.model;

  // Model-switch savings
  const downgrade = Math.max(
    0,
    current - best.base
  );

  const caching = best.caching;

  const batch = best.batch;

  // Routing and committed-capacity discounts
  // require separately validated eligibility.
  // Do not assume them automatically.

  const routing = 0;

  const capacity = 0;

  const optimized = best.optimized;

  // Top three affordable options,
  // ranked by estimated optimized cost.

  const top = candidates
    .slice(0, 3)
    .map((plan) => plan.model);

  return {
    workload,
    current,
    chosen,
    optimized,
    downgrade,
    caching,
    batch,
    routing,
    capacity,
    top,

    qualityMet: true,
  };
}

// ==========================================
// CALCULATE COMPLETE REPORT
// ==========================================

export function calculateReport(
  workloads: Workload[]
): Report {
  const lines = workloads.map(
    (workload) => calculateLine(workload)
  );

  const totalCurrent = lines.reduce(
    (sum, line) => sum + line.current,
    0
  );

  const totalOptimized = lines.reduce(
    (sum, line) => sum + line.optimized,
    0
  );

  const monthlySavings = Math.max(
    0,
    totalCurrent - totalOptimized
  );

  const annualSavings =
    monthlySavings * 12;

  return {
    id: createReportId(),

    createdAt: new Date().toISOString(),

    totalCurrent,

    totalOptimized,

    monthlySavings,

    annualSavings,

    lines,

    levers: {
      downgrade: lines.reduce(
        (sum, line) => sum + line.downgrade,
        0
      ),

      caching: lines.reduce(
        (sum, line) => sum + line.caching,
        0
      ),

      batch: lines.reduce(
        (sum, line) => sum + line.batch,
        0
      ),

      routing: lines.reduce(
        (sum, line) => sum + line.routing,
        0
      ),

      capacity: lines.reduce(
        (sum, line) => sum + line.capacity,
        0
      ),
    },
  };
}