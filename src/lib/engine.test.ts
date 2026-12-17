import { describe, it, expect } from "vitest";

import {
  calculateLine,
  calculateReport,
  modelCost,
} from "./engine";

import { MODELS, findModel } from "./models";

import type { Workload } from "./types";

// ==========================================
// SAMPLE WORKLOAD
// ==========================================

const sample: Workload = {
  id: "1",
  name: "Customer Support Tickets",
  provider: "OpenAI",
  modelId: "gpt-6.3-astra",
  requests: 100000,
  inputTokens: 1000,
  outputTokens: 200,
  task: "classification",
  quality: "cheapest",
  repeatedPrefix: 50,
  batchShare: 30,
};

// ==========================================
// TOKEN COST CALCULATION TESTS
// ==========================================

describe("TokenWise Cost Engine", () => {
  it("calculates input and output token cost", () => {
    const model = findModel("gpt-6.3-astra")!;

    expect(
      modelCost(sample, model)
    ).toBeCloseTo(1600, 5);
  });

  it("calculates cached input token cost correctly", () => {
    const model = findModel("gpt-6.3-astra")!;

    expect(
      modelCost(sample, model, 0.5)
    ).toBeCloseTo(1220, 5);
  });

  it("calculates batch discounts correctly", () => {
    const model = findModel("gpt-6.3-astra")!;

    expect(
      modelCost(sample, model, 0, 0.5)
    ).toBeCloseTo(1200, 5);
  });

  it("combines supported caching and batch discounts", () => {
    const model = findModel("gpt-6.3-astra")!;

    expect(
      modelCost(sample, model, 0.5, 0.5)
    ).toBeCloseTo(915, 5);
  });

  it("does not stack Groq caching and batch discounts", () => {
    const model = findModel(
      "openai/gpt-oss-20b"
    )!;

    expect(
      modelCost(sample, model, 0.5, 0.5)
    ).toBeCloseTo(16.15, 5);
  });

  it("uses only batch pricing for fully batched Groq requests", () => {
    const model = findModel(
      "openai/gpt-oss-20b"
    )!;

    expect(
      modelCost(sample, model, 1, 1)
    ).toBeCloseTo(12.1, 5);
  });

  it("returns zero cost for zero traffic", () => {
    expect(
      modelCost(
        {
          ...sample,
          requests: 0,
        },
        MODELS[0]
      )
    ).toBe(0);
  });

  it("clamps invalid discount percentages", () => {
    const model = MODELS[0];

    expect(
      modelCost(sample, model, 2, 2)
    ).toBeCloseTo(
      modelCost(sample, model, 1, 1),
      5
    );

    expect(
      modelCost(sample, model, -1, -1)
    ).toBeCloseTo(
      modelCost(sample, model),
      5
    );
  });

  it("keeps costs non-negative for negative inputs", () => {
    const result = calculateLine({
      ...sample,
      requests: -1000,
      inputTokens: -500,
      outputTokens: -100,
    });

    expect(
      result.current
    ).toBeGreaterThanOrEqual(0);

    expect(
      result.optimized
    ).toBeGreaterThanOrEqual(0);
  });

  it("handles OpenAI long-context pricing", () => {
    const model = findModel(
      "gpt-6.3-astra"
    )!;

    const workload: Workload = {
      ...sample,
      requests: 1,
      inputTokens: 300000,
      outputTokens: 1000,
    };

    expect(
      modelCost(workload, model)
    ).toBeCloseTo(4.86, 5);
  });

  it("calculates the GPT-4.1 customer support example correctly", () => {
    const model = findModel("gpt-4.1")!;

    const workload: Workload = {
      ...sample,
      modelId: "gpt-4.1",
      requests: 50000,
      inputTokens: 1200,
      outputTokens: 350,
    };

    expect(
      modelCost(workload, model)
    ).toBeCloseTo(260, 5);
  });
});

// ==========================================
// MODEL RECOMMENDATION TESTS
// ==========================================

describe("Model Recommendation Engine", () => {
  it("retains the current model when it is already the cheapest option", () => {
    const result = calculateLine({
      ...sample,
      provider: "Mistral",
      modelId: "ministral-3b-2512",
    });

    expect(
      result.chosen.id
    ).toBe("ministral-3b-2512");
  });

  it("respects balanced quality requirements", () => {
    const result = calculateLine({
      ...sample,
      quality: "balanced",
    });

    expect([
      "frontier",
      "balanced",
    ]).toContain(result.chosen.tier);

    expect(result.qualityMet).toBe(true);
  });

  it("respects frontier quality requirements", () => {
    const result = calculateLine({
      ...sample,
      quality: "frontier",
    });

    expect(
      result.chosen.tier
    ).toBe("frontier");

    expect(result.qualityMet).toBe(true);
  });

  it("returns a warning when no affordable model meets the quality requirement", () => {
    const result = calculateLine({
      ...sample,
      provider: "Mistral",
      modelId: "ministral-3b-2512",
      quality: "frontier",
    });

    expect(result.qualityMet).toBe(false);

    expect(result.warning).toBeDefined();

    expect(result.optimized).toBe(
      result.current
    );
  });

  it("rejects unsupported model identifiers", () => {
    expect(() =>
      calculateLine({
        ...sample,
        modelId: "unknown-model",
      })
    ).toThrow("Unknown model");
  });

  it("supports legacy model identifiers", () => {
    const result = calculateLine({
      ...sample,
      provider: "Anthropic",
      modelId: "claude-sonnet-5.5",
      quality: "balanced",
    });

    expect(
      result.workload.modelId
    ).toBe("claude-sonnet-5-5");

    expect(
      result.current
    ).toBeCloseTo(400, 5);
  });

  it("does not recommend deprecated models to new users", () => {
    const result = calculateLine(sample);

    const legacyModels = [
      "gpt-4.1",
      "gpt-4.1-mini",
    ];

    expect(
      legacyModels
    ).not.toContain(result.chosen.id);

    for (const model of result.top) {
      expect(
        legacyModels
      ).not.toContain(model.id);
    }
  });

  it("never recommends a higher optimized cost across all models", () => {
    const qualities: Workload["quality"][] = [
      "cheapest",
      "balanced",
      "frontier",
    ];

    for (const model of MODELS) {
      for (const quality of qualities) {
        const result = calculateLine({
          ...sample,
          provider: model.provider,
          modelId: model.id,
          quality,
        });

        expect(
          result.optimized
        ).toBeLessThanOrEqual(
          result.current
        );

        expect(
          result.optimized
        ).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

// ==========================================
// SAVINGS AND REPORT TESTS
// ==========================================

describe("Savings and Report Generation", () => {
  it("applies savings without double counting", () => {
    const result = calculateLine(sample);

    const totalSavings =
      result.downgrade +
      result.caching +
      result.batch +
      result.routing +
      result.capacity;

    expect(
      result.optimized
    ).toBeCloseTo(
      result.current - totalSavings,
      5
    );
  });

  it("does not claim unverified routing or capacity savings", () => {
    const result = calculateLine(sample);

    expect(result.routing).toBe(0);

    expect(result.capacity).toBe(0);
  });

  it("calculates totals for multiple workloads", () => {
    const workloads: Workload[] = [
      sample,
      {
        ...sample,
        id: "2",
        name: "AI Chatbot",
        requests: 50000,
        task: "chat",
        quality: "balanced",
      },
    ];

    const report = calculateReport(workloads);

    expect(report.lines).toHaveLength(2);

    const expectedCurrent =
      report.lines.reduce(
        (sum, line) => sum + line.current,
        0
      );

    const expectedOptimized =
      report.lines.reduce(
        (sum, line) => sum + line.optimized,
        0
      );

    expect(
      report.totalCurrent
    ).toBeCloseTo(expectedCurrent, 5);

    expect(
      report.totalOptimized
    ).toBeCloseTo(expectedOptimized, 5);

    expect(
      report.monthlySavings
    ).toBeCloseTo(
      expectedCurrent - expectedOptimized,
      5
    );
  });

  it("calculates annual savings as twelve months", () => {
    const report = calculateReport([sample]);

    expect(
      report.annualSavings
    ).toBeCloseTo(
      report.monthlySavings * 12,
      5
    );
  });

  it("handles empty workload reports safely", () => {
    const report = calculateReport([]);

    expect(report.lines).toHaveLength(0);

    expect(report.totalCurrent).toBe(0);

    expect(report.totalOptimized).toBe(0);

    expect(report.monthlySavings).toBe(0);

    expect(report.annualSavings).toBe(0);
  });

  it("generates unique and valid report identifiers", () => {
    const first = calculateReport([sample]);

    const second = calculateReport([sample]);

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    expect(first.id).toMatch(uuidPattern);

    expect(second.id).toMatch(uuidPattern);

    expect(first.id).not.toBe(second.id);

    expect(
      Number.isNaN(
        Date.parse(first.createdAt)
      )
    ).toBe(false);
  });
});