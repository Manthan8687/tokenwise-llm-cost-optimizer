// ==========================================
// TASK TYPES
// ==========================================

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

// ==========================================
// QUALITY REQUIREMENTS
// ==========================================

export type Quality =
  | "frontier"
  | "balanced"
  | "cheapest";

export type ModelTier =
  | "frontier"
  | "balanced"
  | "efficient";

// ==========================================
// WORKLOAD
// ==========================================

export type Workload = {
  id: string;
  name: string;
  provider: string;
  modelId: string;

  requests: number;
  inputTokens: number;
  outputTokens: number;

  task: TaskType;
  quality: Quality;

  repeatedPrefix: number;
  batchShare: number;
};

// ==========================================
// AI MODEL
// ==========================================

export type Model = {
  id: string;
  name: string;
  provider: string;

  input: number;
  output: number;

  cachedInput?: number;
  batchDiscount?: number;

  tier: ModelTier;

  source: string;
  sourceUrl: string;
};

// ==========================================
// OPTIMIZATION LEVERS
// ==========================================

export type OptimizationLevers = {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  capacity: number;
};

// ==========================================
// INDIVIDUAL WORKLOAD RESULT
// ==========================================

export type LineResult = OptimizationLevers & {
  workload: Workload;

  current: number;
  optimized: number;

  chosen: Model;
  top: Model[];

  // Optional to support previously saved reports.
  qualityMet?: boolean;

  warning?: string;
};

// ==========================================
// COMPLETE OPTIMIZATION REPORT
// ==========================================

export type Report = {
  id: string;
  createdAt: string;

  totalCurrent: number;
  totalOptimized: number;

  monthlySavings: number;
  annualSavings: number;

  lines: LineResult[];

  levers: OptimizationLevers;
};