"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  MODELS,
  providers,
  findModel,
  PRICING_LAST_UPDATED,
} from "@/lib/models";

import { calculateReport } from "@/lib/engine";

import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  DEFAULT_RATES,
  formatCurrency,
  isCurrencyCode,
} from "@/lib/currency";

import type {
  CurrencyCode,
  CurrencyResponse,
  ExchangeRates,
} from "@/lib/currency";

import type {
  Workload,
  TaskType,
  Quality,
  Report,
} from "@/lib/types";

// ==========================================
// TYPES
// ==========================================

type NumericField =
  | "requests"
  | "inputTokens"
  | "outputTokens";

type DraftWorkload = Omit<
  Workload,
  NumericField | "task" | "quality" | "provider"
> & {
  requests: number | "";
  inputTokens: number | "";
  outputTokens: number | "";
  provider: string;
  task: TaskType | "";
  quality: Quality | "";
};

type HistoryEntry = {
  id: string;
  createdAt: string;
  workloads: Workload[];
  report: Report;
};

type TokenWiseProps = {
  historyOnly?: boolean;
};

// ==========================================
// STORAGE KEYS
// ==========================================

const HISTORY_KEY = "tokenwise-history";
const CURRENCY_KEY = "tokenwise-currency";

// ==========================================
// ID GENERATION
// ==========================================

function createId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `workload-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

// ==========================================
// EMPTY WORKLOAD
// ==========================================

const fresh = (id?: string): DraftWorkload => ({
  id: id ?? createId(),
  name: "",
  provider: "",
  modelId: "",
  requests: "",
  inputTokens: "",
  outputTokens: "",
  task: "",
  quality: "",
  repeatedPrefix: 0,
  batchShare: 0,
});

// ==========================================
// NUMERIC INPUT
// ==========================================

function parseNumber(value: string): number | "" {
  if (value.trim() === "") return "";

  if (!/^\d+$/.test(value)) return "";

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < 0
  ) {
    return "";
  }

  return number;
}

function inferredNumber(
  value: number | undefined
): number | "" {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return "";
  }

  return parseNumber(
    String(Math.round(value))
  );
}

// ==========================================
// TASK AND QUALITY OPTIONS
// ==========================================

const tasks: [TaskType, string][] = [
  ["chat", "Chat"],
  ["classification", "Classification / extraction"],
  ["summarisation", "Summarisation"],
  ["code", "Code generation"],
  ["rag", "RAG / Q&A"],
  ["agentic", "Agentic / multi-step"],
];

const qualities: [Quality, string][] = [
  ["frontier", "Frontier — highest quality"],
  ["balanced", "Balanced — quality and cost"],
  ["cheapest", "Cheapest that works"],
];

const numericFields: {
  key: NumericField;
  label: string;
  placeholder: string;
}[] = [
  {
    key: "requests",
    label: "Requests / month",
    placeholder: "Enter monthly requests",
  },
  {
    key: "inputTokens",
    label: "Input tokens / request",
    placeholder: "Enter input tokens",
  },
  {
    key: "outputTokens",
    label: "Output tokens / request",
    placeholder: "Enter output tokens",
  },
];

// ==========================================
// VALIDATE WORKLOAD
// ==========================================

function isValidWorkload(
  w: DraftWorkload
): w is Workload {
  return (
    w.name.trim().length > 0 &&
    w.provider !== "" &&
    w.modelId !== "" &&
    MODELS.some(
      (model) =>
        model.id === w.modelId &&
        model.provider === w.provider
    ) &&
    typeof w.requests === "number" &&
    Number.isSafeInteger(w.requests) &&
    w.requests > 0 &&
    typeof w.inputTokens === "number" &&
    Number.isSafeInteger(w.inputTokens) &&
    w.inputTokens >= 0 &&
    typeof w.outputTokens === "number" &&
    Number.isSafeInteger(w.outputTokens) &&
    w.outputTokens >= 0 &&
    w.inputTokens + w.outputTokens > 0 &&
    tasks.some(([value]) => value === w.task) &&
    qualities.some(([value]) => value === w.quality) &&
    Number.isFinite(w.repeatedPrefix) &&
    w.repeatedPrefix >= 0 &&
    w.repeatedPrefix <= 100 &&
    Number.isFinite(w.batchShare) &&
    w.batchShare >= 0 &&
    w.batchShare <= 100
  );
}

// ==========================================
// VALIDATE SAVED HISTORY
// ==========================================

function isHistoryEntry(
  value: unknown
): value is HistoryEntry {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return false;
  }

  const entry = value as Partial<HistoryEntry>;

  const report = entry.report;

  return (
    typeof entry.id === "string" &&
    typeof entry.createdAt === "string" &&
    Array.isArray(entry.workloads) &&
    entry.workloads.length > 0 &&
    entry.workloads.every(
      (w) =>
        w &&
        typeof w.id === "string" &&
        typeof w.name === "string" &&
        typeof w.modelId === "string" &&
        typeof w.provider === "string"
    ) &&
    !!report &&
    Array.isArray(report.lines) &&
    report.lines.every(
      (line) =>
        line &&
        line.workload &&
        line.chosen &&
        Array.isArray(line.top)
    ) &&
    !!report.levers &&
    Number.isFinite(report.totalCurrent) &&
    Number.isFinite(report.totalOptimized) &&
    Number.isFinite(report.monthlySavings) &&
    Number.isFinite(report.annualSavings)
  );
}

function readHistory(): HistoryEntry[] {
  const saved =
    window.localStorage.getItem(HISTORY_KEY);

  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid saved history");
  }

  return parsed
    .filter(isHistoryEntry)
    .sort(
      (a, b) =>
        (Date.parse(b.createdAt) || 0) -
        (Date.parse(a.createdAt) || 0)
    );
}

// ==========================================
// LEGACY MODEL COMPATIBILITY
// ==========================================

function normalizeWorkload(
  w: Workload
): DraftWorkload {
  const model = findModel(w.modelId);

  return {
    ...w,

    provider:
      model?.provider ??
      (
        providers.includes(w.provider)
          ? w.provider
          : ""
      ),

    modelId: model?.id ?? "",
  };
}

// ==========================================
// SHARED APPLICATION COMPONENT
// ==========================================

export default function TokenWise({
  historyOnly = false,
}: TokenWiseProps) {
  const router = useRouter();

  const [items, setItems] =
    useState<DraftWorkload[]>(
      () => [fresh("initial-workload")]
    );

  const [prompt, setPrompt] = useState("");

  const [message, setMessage] = useState("");

  const [busy, setBusy] = useState(false);

  const [report, setReport] =
    useState<Report | null>(null);

  const [email, setEmail] = useState("");

  const [company, setCompany] = useState("");

  const [share, setShare] = useState("");

  const [history, setHistory] =
    useState<HistoryEntry[]>([]);

  const [historyReady, setHistoryReady] =
    useState(false);

  const [historyError, setHistoryError] =
    useState("");

  const [saveMessage, setSaveMessage] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [aiExtracted, setAiExtracted] =
    useState(false);

  const [
    validationMessage,
    setValidationMessage,
  ] = useState("");

  const [restoredReport, setRestoredReport] =
    useState(false);

  // ==========================================
  // CURRENCY STATES
  // ==========================================

  const [currency, setCurrency] =
    useState<CurrencyCode>(DEFAULT_CURRENCY);

  const [exchangeRates, setExchangeRates] =
    useState<ExchangeRates>(DEFAULT_RATES);

  const [currencyLoading, setCurrencyLoading] =
    useState(true);

  const [currencyError, setCurrencyError] =
    useState("");

  const [ratesUpdatedAt, setRatesUpdatedAt] =
    useState<string | null>(null);

  const [currencyReady, setCurrencyReady] =
    useState(false);

  // ==========================================
  // LOAD CURRENCY PREFERENCE
  // ==========================================

  useEffect(() => {
    try {
      const savedCurrency =
        window.localStorage.getItem(CURRENCY_KEY);

      if (
        savedCurrency &&
        isCurrencyCode(savedCurrency)
      ) {
        setCurrency(savedCurrency);
      }
    } catch {
      // Continue with USD.
    } finally {
      setCurrencyReady(true);
    }
  }, []);

  // ==========================================
  // SAVE CURRENCY PREFERENCE
  // ==========================================

  useEffect(() => {
    if (!currencyReady) return;

    try {
      window.localStorage.setItem(
        CURRENCY_KEY,
        currency
      );
    } catch {
      // Continue without storage.
    }
  }, [currency, currencyReady]);

  // ==========================================
  // FETCH EXCHANGE RATES
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadExchangeRates() {
      setCurrencyLoading(true);
      setCurrencyError("");

      try {
        const response = await fetch(
          "/api/currency",
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            "Exchange rates unavailable"
          );
        }

        const data: CurrencyResponse =
          await response.json();

        if (
          data.fallback ||
          data.base !== "USD" ||
          !data.rates
        ) {
          throw new Error(
            "Exchange rates unavailable"
          );
        }

        const validRates: ExchangeRates = {
          USD: 1,
        };

        for (const item of CURRENCIES) {
          const rate = data.rates[item.code];

          if (
            typeof rate === "number" &&
            Number.isFinite(rate) &&
            rate > 0
          ) {
            validRates[item.code] = rate;
          }
        }

        if (controller.signal.aborted) return;

        setExchangeRates(validRates);

        setRatesUpdatedAt(data.updatedAt);
      } catch {
        if (controller.signal.aborted) return;

        setExchangeRates(DEFAULT_RATES);

        setRatesUpdatedAt(null);

        setCurrencyError(
          "Exchange rates unavailable. Showing USD."
        );
      } finally {
        if (!controller.signal.aborted) {
          setCurrencyLoading(false);
        }
      }
    }

    void loadExchangeRates();

    return () => controller.abort();
  }, []);

  const activeCurrency: CurrencyCode =
    !currencyLoading &&
    !currencyError &&
    typeof exchangeRates[currency] === "number"
      ? currency
      : "USD";

  const activeRate =
    exchangeRates[activeCurrency] ?? 1;

  const money = (amount: number) =>
    formatCurrency(
      amount,
      activeCurrency,
      exchangeRates
    );

  function changeCurrency(value: string) {
    if (isCurrencyCode(value)) {
      setCurrency(value);
    }
  }

  // ==========================================
  // CURRENCY DROPDOWN
  // ==========================================

  function currencyDropdown(
    label: string,
    fullName = false
  ) {
    return (
      <select
        suppressHydrationWarning
        aria-label={label}
        value={activeCurrency}
        onChange={(event) =>
          changeCurrency(event.target.value)
        }
      >
        {CURRENCIES.map((item) => (
          <option
            key={item.code}
            value={item.code}
            disabled={
              item.code !== "USD" &&
              (
                currencyLoading ||
                !!currencyError ||
                !exchangeRates[item.code]
              )
            }
          >
            {item.flag} {item.code}

            {fullName
              ? ` — ${item.name}`
              : ""}
          </option>
        ))}
      </select>
    );
  }

  // ==========================================
  // EXCHANGE RATE STATUS
  // ==========================================

  function exchangeRateInfo() {
    return (
      <div
        className="exchange-rate-info"
        role="status"
      >
        <div className="exchange-rate-main">
          <span className="exchange-rate-dot" />

          <div>
            <b>
              {currencyLoading
                ? "Fetching exchange rates..."
                : currencyError
                  ? currencyError
                  : activeCurrency !== currency
                    ? "Selected currency unavailable. Showing USD."
                    : `1 USD = ${activeRate.toLocaleString(
                        "en-US",
                        {
                          maximumFractionDigits: 6,
                        }
                      )} ${activeCurrency}`}
            </b>

            <small>
              {ratesUpdatedAt
                ? `Rates updated: ${new Date(
                    ratesUpdatedAt
                  ).toLocaleString()}`
                : "Base calculation currency: USD"}
            </small>

            <small>
              Indicative conversion rates.
              Actual payment rates may vary.
            </small>
          </div>
        </div>

        <a
          href="https://www.exchangerate-api.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Rates by ExchangeRate-API ↗
        </a>
      </div>
    );
  }

  // ==========================================
  // MOBILE NAVIGATION
  // ==========================================

  function toggleMenu() {
    setMenuOpen((previous) => !previous);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);

        document
          .getElementById("mobile-menu-toggle")
          ?.focus();
      }
    }

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [menuOpen]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 901px)"
    );

    function handleResize(
      event: MediaQueryListEvent
    ) {
      if (event.matches) {
        setMenuOpen(false);
      }
    }

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, []);

  // ==========================================
  // LOAD HISTORY AND RESTORE SELECTED REPORT
  // ==========================================

  useEffect(() => {
    try {
      const savedHistory = readHistory();

      setHistory(savedHistory);

      if (!historyOnly) {
        const url = new URL(
          window.location.href
        );

        const restoreId =
          url.searchParams.get("restore");

        if (restoreId) {
          const entry = savedHistory.find(
            (item) => item.id === restoreId
          );

          if (entry) {
            const restoredItems =
              entry.workloads.map(normalizeWorkload);

            setItems(restoredItems);

            setReport({ ...entry.report });

            setRestoredReport(true);

            setMessage(
              restoredItems.some(
                (w) => !w.modelId
              )
                ? "Saved report restored. Select a supported model before recalculating."
                : "Previous calculation restored successfully."
            );
          } else {
            setMessage(
              "The selected calculation is no longer available."
            );
          }

          url.searchParams.delete("restore");

          window.history.replaceState(
            window.history.state,
            "",
            url.pathname +
              url.search +
              url.hash
          );
        }
      }
    } catch {
      setHistoryError(
        "Previous history could not be loaded."
      );
    } finally {
      setHistoryReady(true);
    }
  }, [historyOnly]);

  // ==========================================
  // SYNCHRONIZE HISTORY BETWEEN BROWSER TABS
  // ==========================================

  useEffect(() => {
    function handleStorage(
      event: StorageEvent
    ) {
      if (
        event.key === HISTORY_KEY ||
        event.key === null
      ) {
        try {
          setHistory(readHistory());

          setHistoryError("");
        } catch {
          setHistoryError(
            "Unable to synchronize browser history."
          );
        }
      }

      if (
        event.key === CURRENCY_KEY &&
        event.newValue &&
        isCurrencyCode(event.newValue)
      ) {
        setCurrency(event.newValue);
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  // ==========================================
  // SAVE HISTORY
  // ==========================================

  function commitHistory(
    nextHistory: HistoryEntry[]
  ) {
    setHistory(nextHistory);

    try {
      window.localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(nextHistory)
      );

      setHistoryError("");
    } catch {
      setHistoryError(
        "Browser storage is unavailable or full. Changes may not persist after refreshing."
      );
    }
  }

  // ==========================================
  // SCROLL TO RESULTS
  // ==========================================

  useEffect(() => {
    if (report && !historyOnly) {
      document
        .getElementById("results")
        ?.scrollIntoView({
          behavior: "smooth",
        });
    }
  }, [report, historyOnly]);

  const result = report;

  const formComplete =
    items.length > 0 &&
    items.every(isValidWorkload);

  // Homepage displays three entries only.
  // History page displays every saved entry.

  const visibleHistory = historyOnly
    ? history
    : history.slice(0, 3);

  const homeSection = (section: string) =>
    historyOnly
      ? `/${section}`
      : section;

  // ==========================================
  // UPDATE WORKLOAD
  // ==========================================

  function update(
    id: string,
    patch: Partial<DraftWorkload>
  ) {
    setItems((previous) =>
      previous.map((workload) =>
        workload.id === id
          ? { ...workload, ...patch }
          : workload
      )
    );

    setValidationMessage("");
    setReport(null);
    setShare("");
    setSaveMessage("");
    setRestoredReport(false);
  }

  // ==========================================
  // ADD WORKLOAD
  // ==========================================

  function addWorkload() {
    setItems((previous) => [
      ...previous,
      fresh(),
    ]);

    setValidationMessage("");
    setReport(null);
    setShare("");
    setSaveMessage("");
    setRestoredReport(false);
  }

  // ==========================================
  // REMOVE WORKLOAD
  // ==========================================

  function removeWorkload(id: string) {
    setItems((previous) =>
      previous.length > 1
        ? previous.filter(
            (workload) => workload.id !== id
          )
        : previous
    );

    setValidationMessage("");
    setReport(null);
    setShare("");
    setSaveMessage("");
    setRestoredReport(false);
  }

  // ==========================================
  // RESET CALCULATOR
  // ==========================================

  function resetForm() {
    if (busy || saving) return;

    setItems([fresh()]);
    setPrompt("");
    setReport(null);
    setShare("");
    setEmail("");
    setCompany("");
    setMessage("");
    setSaveMessage("");
    setValidationMessage("");
    setAiExtracted(false);
    setRestoredReport(false);
  }

  // ==========================================
  // AI WORKLOAD EXTRACTION
  // ==========================================

  async function analyze() {
    if (
      prompt.trim().length < 10 ||
      busy ||
      saving
    ) {
      return;
    }

    setBusy(true);
    setMessage("");
    setValidationMessage("");
    setAiExtracted(false);

    try {
      const response = await fetch(
        "/api/intake",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            text: prompt,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "AI intake unavailable"
        );
      }

      if (
        !Array.isArray(data.workloads) ||
        !data.workloads.length
      ) {
        throw new Error(
          "No valid workload found"
        );
      }

      const extracted: DraftWorkload[] =
        data.workloads.map(
          (w: Partial<Workload>) => {
            const selectedModel =
              findModel(w.modelId ?? "");

            return {
              ...fresh(),
              ...w,

              id: createId(),

              name: w.name ?? "",

              provider:
                selectedModel?.provider ?? "",

              modelId:
                selectedModel?.id ?? "",

              requests:
                inferredNumber(w.requests),

              inputTokens:
                inferredNumber(w.inputTokens),

              outputTokens:
                inferredNumber(w.outputTokens),

              task: w.task ?? "",

              quality: w.quality ?? "",

              repeatedPrefix:
                w.repeatedPrefix ?? 0,

              batchShare:
                w.batchShare ?? 0,
            };
          }
        );

      setItems(extracted);

      setAiExtracted(true);

      setReport(null);
      setShare("");
      setSaveMessage("");
      setRestoredReport(false);

      setMessage(
        `✓ AI successfully extracted ${extracted.length} ${
          extracted.length === 1
            ? "workload"
            : "workloads"
        }. Review the selected model and inferred values before calculating.`
      );
    } catch (error) {
      setMessage(
        "AI extraction failed. " +
          (
            error instanceof Error
              ? error.message
              : "Please try again."
          )
      );
    } finally {
      setBusy(false);
    }
  }

  // ==========================================
  // CALCULATE REPORT
  // ==========================================

  function run() {
    if (
      !historyReady ||
      busy ||
      saving
    ) {
      return;
    }

    const invalidIndex = items.findIndex(
      (w) => !isValidWorkload(w)
    );

    if (invalidIndex !== -1) {
      setValidationMessage(
        `Complete all required fields in workload ${
          invalidIndex + 1
        }. Requests must be greater than zero, and at least one token count must be positive.`
      );

      return;
    }

    try {
      const workloads: Workload[] = items
        .filter(isValidWorkload)
        .map((w) => ({ ...w }));

      if (!workloads.length) return;

      const calculatedReport =
        calculateReport(workloads);

      const historyEntry: HistoryEntry = {
        id: createId(),

        createdAt: new Date().toISOString(),

        workloads,

        report: calculatedReport,
      };

      setReport(calculatedReport);

      setRestoredReport(false);

      // Save all history entries.
      // Only the visible homepage list is limited.

      commitHistory([
        historyEntry,
        ...history,
      ]);

      setShare("");
      setSaveMessage("");
      setValidationMessage("");

      setMessage(
        "Calculation completed and added to your history."
      );
    } catch (error) {
      setValidationMessage(
        "Unable to calculate the report. " +
          (
            error instanceof Error
              ? error.message
              : ""
          )
      );
    }
  }

  // ==========================================
  // RESTORE HISTORY
  // ==========================================

  function restoreHistory(
    entry: HistoryEntry
  ) {
    if (busy || saving) return;

    // From the dedicated history page,
    // return to homepage and restore by ID.

    if (historyOnly) {
      router.push(
        `/?restore=${encodeURIComponent(
          entry.id
        )}`
      );

      return;
    }

    const restoredItems =
      entry.workloads.map(normalizeWorkload);

    setItems(restoredItems);

    setReport({ ...entry.report });

    setRestoredReport(true);

    setShare("");
    setSaveMessage("");
    setValidationMessage("");
    setAiExtracted(false);

    setMessage(
      restoredItems.some(
        (w) => !w.modelId
      )
        ? "Saved report restored. Select a supported model before recalculating."
        : "Previous calculation restored successfully."
    );
  }

  // ==========================================
  // DELETE INDIVIDUAL HISTORY
  // ==========================================

  function deleteHistory(id: string) {
    commitHistory(
      history.filter(
        (entry) => entry.id !== id
      )
    );
  }

  // ==========================================
  // CLEAR ALL HISTORY
  // ==========================================

  function clearHistory() {
    const confirmed = window.confirm(
      "Are you sure you want to delete all calculation history? This action cannot be undone."
    );

    if (confirmed) {
      commitHistory([]);
    }
  }

  // ==========================================
  // SAVE REPORT TO SUPABASE
  // ==========================================

  async function save() {
    if (!report || saving || busy) return;

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email.trim()
      )
    ) {
      setSaveMessage(
        "Enter a valid email address to save this report."
      );

      return;
    }

    setSaving(true);
    setSaveMessage("");

    try {
      const response = await fetch(
        "/api/reports",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            report,
            email: email.trim(),
            company: company.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not save"
        );
      }

      setShare(data.url);

      setSaveMessage(
        "Report saved. Check your email if transactional email is configured."
      );
    } catch (error) {
      setSaveMessage(
        "Your calculation remains available locally. Online report saving failed. " +
          (
            error instanceof Error
              ? error.message
              : ""
          )
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // WEBSITE UI
  // ==========================================

  return (
    <main
      className={
        historyOnly
          ? "history-page"
          : ""
      }
    >
      {/* NAVIGATION */}

      <nav
        className="nav"
        aria-label="Main navigation"
      >
        <Link
          className="brand"
          href={historyOnly ? "/" : "#"}
          onClick={closeMenu}
        >
          <span className="brandmark">T</span>

          tokenwise
        </Link>

        <button
          suppressHydrationWarning
          id="mobile-menu-toggle"
          type="button"
          className={`mobile-menu-toggle ${
            menuOpen ? "active" : ""
          }`}
          aria-label={
            menuOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={toggleMenu}
        >
          <span />
          <span />
          <span />
        </button>

        <div
          id="main-navigation"
          className={`navlinks ${
            menuOpen ? "open" : ""
          }`}
        >
          <Link
            href={homeSection("#how")}
            onClick={closeMenu}
          >
            How it works
          </Link>

          <Link
            href={homeSection("#calculator")}
            onClick={closeMenu}
          >
            Calculator
          </Link>

          <Link
            href="/history"
            onClick={closeMenu}
            aria-current={
              historyOnly
                ? "page"
                : undefined
            }
          >
            History

            {history.length > 0 && (
              <span className="history-count">
                {history.length}
              </span>
            )}
          </Link>

          <Link
            href={homeSection("#faq")}
            onClick={closeMenu}
          >
            FAQ
          </Link>

          <Link
            className="mobile-menu-cta"
            href={homeSection("#calculator")}
            onClick={closeMenu}
          >
            Analyze my stack <span>↗</span>
          </Link>
        </div>

        <div className="nav-right">
          <div className="currency-selector">
            <span
              className="currency-globe"
              aria-hidden="true"
            >
              ◎
            </span>

            {currencyDropdown(
              "Display currency"
            )}
          </div>

          <Link
            className="navcta"
            href={homeSection("#calculator")}
            onClick={closeMenu}
          >
            Analyze my stack <span>↗</span>
          </Link>
        </div>
      </nav>

      {/* HOME PAGE CONTENT */}

      {!historyOnly && (
        <>
          {/* HERO */}

          <section className="hero">
            <div className="eyebrow">
              <span className="pulse" />

              FREE LLM COST AUDIT

              <span className="eyebrowline" />
            </div>

            <h1>
              Your AI bill is

              <br />

              <em>optimizable.</em>
            </h1>

            <p className="hero-copy">
              Find the lowest-cost model stack
              that still gets the job done.
              No black-box recommendations —
              just transparent math and
              visible assumptions.
            </p>

            <div className="hero-actions">
              <a
                className="primary"
                href="#calculator"
              >
                Optimize my costs <span>→</span>
              </a>

              <a
                className="textlink"
                href="#how"
              >
                See how it works ↓
              </a>
            </div>

            <div className="hero-foot">
              <span>
                ✳ Built for engineering teams
              </span>

              <span>
                ✓ No login required
              </span>

              <span>
                ◉ Results in seconds
              </span>
            </div>

            <div
              className="hero-art"
              aria-hidden="true"
            >
              <div className="orbit orbit1" />

              <div className="orbit orbit2" />

              <div className="core">
                <span>↓</span>

                <b>AI</b>

                <small>COST / TOKEN</small>
              </div>

              <div className="float-tag tag-a">
                −42%

                <small>
                  illustrative savings
                </small>
              </div>

              <div className="float-tag tag-b">
                MODEL OPTIMIZATION

                <small>
                  compare token costs
                </small>
              </div>

              <div className="float-tag tag-c">
                ↗ {money(18400)}

                <small>
                  example annual savings
                </small>
              </div>
            </div>
          </section>

          {/* SUPPORTED PROVIDERS */}

          <section className="trust">
            <span>
              BUILT FOR TEAMS USING
            </span>

            {[
              "OPENAI",
              "ANTHROPIC",
              "GOOGLE",
              "MISTRAL",
              "DEEPSEEK",
              "GROQ",
            ].map((provider) => (
              <b key={provider}>
                {provider}
              </b>
            ))}
          </section>

          {/* INTRODUCTION */}

          <section
            className="section intro"
            id="how"
          >
            <div>
              <div className="eyebrow">
                THE PROBLEM
              </div>

              <h2>
                You&apos;re probably paying

                <br />

                frontier prices for

                <br />

                <em>everyday tasks.</em>
              </h2>
            </div>

            <div className="intro-right">
              <p>
                Most teams pick one powerful
                model and route everything
                through it. Simple extraction,
                repetitive prompts and
                overnight jobs don&apos;t
                always need the most expensive
                model.
              </p>

              <p>
                TokenWise estimates the savings
                from smarter model choice,
                prompt caching and batch
                processing.
              </p>

              <div className="note">
                ↳ Calculation history stays
                in this browser until you
                choose to save a report online.
                AI-assisted extraction sends
                your description to the server
                and Groq. Do not include
                confidential information.
              </div>
            </div>
          </section>

          {/* CALCULATOR */}

          <section
            className="calculator section"
            id="calculator"
          >
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  01 / YOUR WORKLOAD
                </div>

                <h2>
                  Let&apos;s look under

                  <br />

                  the <em>hood.</em>
                </h2>
              </div>

              <span className="step">
                STEP 01 — INPUT
              </span>
            </div>

            {/* AI EXTRACTION */}

            <div className="intake">
              <div className="intake-top">
                <div>
                  <b>
                    Describe your workload
                  </b>

                  <small>
                    Let AI automatically
                    configure your workload
                  </small>
                </div>

                <span className="ai-pill">
                  {aiExtracted
                    ? "✓ AI EXTRACTED"
                    : "✳ AI POWERED"}
                </span>
              </div>

              <textarea
                suppressHydrationWarning
                aria-label="Describe your workload"
                value={prompt}
                disabled={busy || saving}
                onChange={(event) =>
                  setPrompt(
                    event.target.value
                  )
                }
                placeholder="Describe your AI workload, model, monthly requests and token usage. TokenWise will automatically fill the calculator for you."
                maxLength={4000}
              />

              <div className="intake-bottom">
                <small>
                  {prompt.length}/4000
                  characters · Powered by
                  Groq AI
                </small>

                <button
                  suppressHydrationWarning
                  type="button"
                  className="secondary"
                  disabled={
                    busy ||
                    saving ||
                    prompt.trim().length < 10
                  }
                  onClick={analyze}
                >
                  {busy
                    ? "✳ AI is analyzing..."
                    : "✳ Extract workload ↗"}
                </button>
              </div>
            </div>

            {busy && (
              <div
                className="ai-loading"
                role="status"
              >
                <span className="ai-spinner" />

                <div>
                  <b>
                    Analyzing your workload
                  </b>

                  <small>
                    Identifying models,
                    token usage and
                    optimization requirements...
                  </small>
                </div>
              </div>
            )}

            {message && (
              <div
                className={
                  aiExtracted
                    ? "message ai-success"
                    : "message"
                }
                role="status"
              >
                {message}
              </div>
            )}

            {/* WORKLOAD HEADER */}

            <div className="workload-head">
              <div>
                <b>Workload lines</b>

                <small>
                  Enter details manually
                  or extract them using AI.
                </small>
              </div>

              <div className="workload-actions">
                <button
                  suppressHydrationWarning
                  type="button"
                  className="reset-workload"
                  disabled={busy || saving}
                  onClick={resetForm}
                >
                  ↻ Reset form
                </button>

                <button
                  suppressHydrationWarning
                  type="button"
                  className="add"
                  disabled={busy || saving}
                  onClick={addWorkload}
                >
                  ＋ Add workload
                </button>
              </div>
            </div>

            {/* WORKLOAD FORMS */}

            {items.map((w, i) => (
              <article
                className="workload"
                key={w.id}
              >
                <div className="line-title">
                  <b>
                    <span>
                      {String(i + 1).padStart(
                        2,
                        "0"
                      )}
                    </span>{" "}

                    {w.name || "New workload"}
                  </b>

                  <button
                    suppressHydrationWarning
                    type="button"
                    aria-label="Remove workload"
                    disabled={
                      items.length === 1 ||
                      busy ||
                      saving
                    }
                    onClick={() =>
                      removeWorkload(w.id)
                    }
                  >
                    ×
                  </button>
                </div>

                <fieldset
                  className="fields workload-fieldset"
                  disabled={busy || saving}
                >
                  {/* WORKLOAD NAME */}

                  <label>
                    Workload name

                    <input
                      suppressHydrationWarning
                      value={w.name}
                      placeholder="Enter workload name"
                      onChange={(event) =>
                        update(w.id, {
                          name:
                            event.target.value,
                        })
                      }
                    />
                  </label>

                  {/* PROVIDER */}

                  <label>
                    Provider

                    <select
                      suppressHydrationWarning
                      value={w.provider}
                      className={
                        !w.provider
                          ? "empty-select"
                          : ""
                      }
                      onChange={(event) =>
                        update(w.id, {
                          provider:
                            event.target.value,
                          modelId: "",
                        })
                      }
                    >
                      <option value="" disabled>
                        Select provider
                      </option>

                      {providers.map(
                        (provider) => (
                          <option
                            key={provider}
                            value={provider}
                          >
                            {provider}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  {/* CURRENT MODEL */}

                  <label>
                    Current model

                    <select
                      suppressHydrationWarning
                      value={w.modelId}
                      disabled={!w.provider}
                      className={
                        !w.modelId
                          ? "empty-select"
                          : ""
                      }
                      onChange={(event) =>
                        update(w.id, {
                          modelId:
                            event.target.value,
                        })
                      }
                    >
                      <option value="" disabled>
                        {w.provider
                          ? "Select model"
                          : "Select provider first"}
                      </option>

                      {MODELS.filter(
                        (model) =>
                          model.provider ===
                          w.provider
                      ).map((model) => (
                        <option
                          key={model.id}
                          value={model.id}
                        >
                          {model.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* NUMERIC INPUTS */}

                  {numericFields.map(
                    (field) => (
                      <label key={field.key}>
                        {field.label}

                        <input
                          suppressHydrationWarning
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete="off"
                          placeholder={
                            field.placeholder
                          }
                          value={w[field.key]}
                          onChange={(event) => {
                            const raw =
                              event.target.value;

                            if (
                              raw !== "" &&
                              !/^\d+$/.test(raw)
                            ) {
                              return;
                            }

                            update(w.id, {
                              [field.key]:
                                parseNumber(raw),
                            });
                          }}
                        />
                      </label>
                    )
                  )}

                  {/* TASK */}

                  <label>
                    Task type

                    <select
                      suppressHydrationWarning
                      value={w.task}
                      className={
                        !w.task
                          ? "empty-select"
                          : ""
                      }
                      onChange={(event) =>
                        update(w.id, {
                          task:
                            event.target.value as
                              TaskType | "",
                        })
                      }
                    >
                      <option value="" disabled>
                        Select task type
                      </option>

                      {tasks.map(
                        ([value, label]) => (
                          <option
                            key={value}
                            value={value}
                          >
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  {/* QUALITY */}

                  <label>
                    Quality requirement

                    <select
                      suppressHydrationWarning
                      value={w.quality}
                      className={
                        !w.quality
                          ? "empty-select"
                          : ""
                      }
                      onChange={(event) =>
                        update(w.id, {
                          quality:
                            event.target.value as
                              Quality | "",
                        })
                      }
                    >
                      <option value="" disabled>
                        Select quality requirement
                      </option>

                      {qualities.map(
                        ([value, label]) => (
                          <option
                            value={value}
                            key={value}
                          >
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  {/* REPEATED PREFIX */}

                  <label>
                    Repeated input prefix{" "}

                    <strong>
                      {w.repeatedPrefix}%
                    </strong>

                    <input
                      suppressHydrationWarning
                      type="range"
                      min="0"
                      max="100"
                      value={w.repeatedPrefix}
                      onChange={(event) =>
                        update(w.id, {
                          repeatedPrefix:
                            Number(
                              event.target.value
                            ),
                        })
                      }
                    />
                  </label>

                  {/* BATCH SHARE */}

                  <label>
                    Batch eligible requests{" "}

                    <strong>
                      {w.batchShare}%
                    </strong>

                    <input
                      suppressHydrationWarning
                      type="range"
                      min="0"
                      max="100"
                      value={w.batchShare}
                      onChange={(event) =>
                        update(w.id, {
                          batchShare:
                            Number(
                              event.target.value
                            ),
                        })
                      }
                    />
                  </label>
                </fieldset>
              </article>
            ))}

            {validationMessage && (
              <div
                className="validation-message"
                role="alert"
              >
                {validationMessage}
              </div>
            )}

            {/* CALCULATE BUTTON */}

            <div className="calcbar">
              <div>
                <b>
                  {items.length} workload{" "}

                  {items.length === 1
                    ? "line"
                    : "lines"}
                </b>

                <small>
                  {formComplete
                    ? "✓ All required fields are complete."
                    : "Complete all required fields to calculate."}
                </small>
              </div>

              <button
                suppressHydrationWarning
                type="button"
                className="primary"
                disabled={
                  !historyReady ||
                  busy ||
                  saving
                }
                onClick={run}
              >
                Calculate my savings{" "}
                <span>→</span>
              </button>
            </div>
          </section>

          {/* CALCULATION RESULTS */}

          {result && (
            <section
              className="results section"
              id="results"
            >
              <div className="section-head">
                <div>
                  <div className="eyebrow">
                    02 / YOUR RESULTS
                  </div>

                  <h2>
                    Make your budget

                    <br />

                    work <em>smarter.</em>
                  </h2>
                </div>

                <div className="results-currency">
                  <span className="step">
                    ESTIMATE · {activeCurrency}
                    {" "}/ MONTH
                  </span>

                  {currencyDropdown(
                    "Results currency",
                    true
                  )}
                </div>
              </div>

              <div
                className="history-success"
                role="status"
              >
                <span>
                  {historyError ||
                    "✓ Calculation history is stored locally."}
                </span>

                <Link href="/history">
                  View history ↗
                </Link>
              </div>

              {restoredReport && (
                <div className="note">
                  This report contains previously
                  saved estimates. Recalculate
                  the workload to use the latest
                  TokenWise pricing and
                  optimization logic.
                </div>
              )}

              <div className="pricing-update">
                Current pricing catalog reviewed:
                {" "}{PRICING_LAST_UPDATED}
              </div>

              {exchangeRateInfo()}

              {/* SUMMARY METRICS */}

              <div className="metrics">
                <div className="metric">
                  <small>
                    CURRENT MONTHLY SPEND
                  </small>

                  <strong>
                    {money(result.totalCurrent)}
                  </strong>

                  <span>
                    Based on list token rates
                  </span>

                  {activeCurrency !== "USD" && (
                    <span>
                      Original:{" "}

                      {formatCurrency(
                        result.totalCurrent,
                        "USD",
                        DEFAULT_RATES
                      )}{" "}USD
                    </span>
                  )}
                </div>

                <div className="metric highlight">
                  <small>
                    OPTIMIZED MONTHLY SPEND
                  </small>

                  <strong>
                    {money(
                      result.totalOptimized
                    )}
                  </strong>

                  <span>
                    After selected levers
                  </span>

                  {activeCurrency !== "USD" && (
                    <span>
                      Original:{" "}

                      {formatCurrency(
                        result.totalOptimized,
                        "USD",
                        DEFAULT_RATES
                      )}{" "}USD
                    </span>
                  )}
                </div>

                <div className="metric">
                  <small>
                    ANNUAL SAVINGS
                  </small>

                  <strong className="green">
                    {money(
                      result.annualSavings
                    )}
                  </strong>

                  <span>
                    {result.totalCurrent
                      ? Math.round(
                          (
                            result.monthlySavings /
                            result.totalCurrent
                          ) * 100
                        )
                      : 0}
                    % estimated reduction
                  </span>

                  {activeCurrency !== "USD" && (
                    <span>
                      Original:{" "}

                      {formatCurrency(
                        result.annualSavings,
                        "USD",
                        DEFAULT_RATES
                      )}{" "}USD
                    </span>
                  )}
                </div>
              </div>

              {/* SAVINGS OPPORTUNITY */}

              {result.monthlySavings < 50 ? (
                <div className="honest">
                  Estimated savings are below
                  {" "}{money(50)}/month.
                  Don&apos;t force an
                  optimization that
                  isn&apos;t there.
                </div>
              ) : result.monthlySavings > 1000 ? (
                <div className="honest opportunity">
                  High-volume opportunity:
                  estimated savings exceed
                  {" "}{money(1000)}/month.
                  Explore eligible committed
                  capacity separately.
                </div>
              ) : null}

              {/* OPTIMIZATION BREAKDOWN */}

              <div className="result-grid">
                <div className="panel">
                  <div className="panel-title">
                    <b>
                      Where savings come from
                    </b>

                    <small>
                      Sequential, non-overlapping
                      estimates · {activeCurrency}
                    </small>
                  </div>

                  {Object.entries(
                    result.levers
                  ).map(([key, value]) => (
                    <div
                      className="lever"
                      key={key}
                    >
                      <div>
                        <span>
                          {key === "capacity"
                            ? "Committed capacity"
                            : key === "downgrade"
                              ? "Model optimization"
                              : key
                                  .charAt(0)
                                  .toUpperCase() +
                                key.slice(1)}
                        </span>

                        <b>{money(value)}</b>
                      </div>

                      <div className="track">
                        <i
                          style={{
                            width: `${
                              result.monthlySavings
                                ? Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      (
                                        value /
                                        result.monthlySavings
                                      ) * 100
                                    )
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}

                  <small className="disclaimer">
                    New calculations exclude
                    unverified routing and
                    capacity discounts.
                    Cache hits and model quality
                    are not guaranteed.
                  </small>
                </div>

                <div className="panel">
                  <div className="panel-title">
                    <b>
                      Optimization sequence
                    </b>

                    <small>
                      Levers and eligibility
                    </small>
                  </div>

                  <ol className="sequence">
                    <li>
                      <b>Model optimization</b>

                      <span>
                        Compare affordable models
                        within the required
                        quality tier.
                      </span>
                    </li>

                    <li>
                      <b>Prompt caching</b>

                      <span>
                        Estimate potential savings
                        using eligible repeated
                        input and cache-read rates.
                      </span>
                    </li>

                    <li>
                      <b>Batch processing</b>

                      <span>
                        Apply supported discounts
                        to eligible requests.
                      </span>
                    </li>

                    <li>
                      <b>Smart routing</b>

                      <span>
                        Requires a validated
                        routing policy before
                        savings can be included.
                      </span>
                    </li>

                    <li>
                      <b>Committed capacity</b>

                      <span>
                        Requires separately
                        confirmed provider
                        pricing and eligibility.
                      </span>
                    </li>
                  </ol>
                </div>
              </div>

              {/* INDIVIDUAL RESULTS */}

              {result.lines.map((line, i) => (
                <div
                  className="line-result"
                  key={line.workload.id}
                >
                  <div className="line-result-head">
                    <div>
                      <small>
                        WORKLOAD{" "}

                        {String(i + 1).padStart(
                          2,
                          "0"
                        )}
                      </small>

                      <h3>
                        {line.workload.name}
                      </h3>

                      <span>
                        {line.workload.provider}
                        {" "}·{" "}
                        {line.workload.modelId}
                      </span>
                    </div>

                    <div className="saving">
                      {money(
                        line.current -
                        line.optimized
                      )}

                      <small>
                        monthly saving
                      </small>
                    </div>
                  </div>

                  {/* QUALITY WARNING */}

                  {line.qualityMet === false && (
                    <div
                      className="quality-warning"
                      role="alert"
                    >
                      <b>
                        Quality requirement
                        not satisfied
                      </b>

                      <p>
                        {line.warning ||
                          "No affordable model meets the requested quality tier."}
                      </p>

                      <small>
                        The current model has
                        been retained. Increase
                        the budget or review
                        your quality requirement.
                      </small>
                    </div>
                  )}

                  <div className="compare">
                    <div>
                      <small>CURRENT</small>

                      <b>
                        {money(line.current)}
                      </b>

                      <span>
                        {line.workload.modelId}
                      </span>
                    </div>

                    <div className="arrow">
                      →
                    </div>

                    <div>
                      <small>
                        {line.qualityMet === false
                          ? "RETAINED MODEL"
                          : "RECOMMENDED"}
                      </small>

                      <b>
                        {money(line.optimized)}
                      </b>

                      <span>
                        {line.chosen.name}
                      </span>
                    </div>
                  </div>

                  <p className="reason">
                    This recommendation uses
                    estimated token prices and
                    the selected quality
                    requirement. Validate
                    quality against your own
                    evaluation set before
                    switching.
                  </p>

                  {/* MODEL PRICING TABLE */}

                  <div
                    className="table-scroll"
                    tabIndex={0}
                    role="region"
                    aria-label="Model pricing comparison"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>MODEL OPTION</th>

                          <th>
                            INPUT / 1M
                            {" "}({activeCurrency})
                          </th>

                          <th>
                            OUTPUT / 1M
                            {" "}({activeCurrency})
                          </th>

                          <th>
                            QUALITY TIER
                          </th>

                          <th>
                            PRICE SOURCE
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {line.top.map(
                          (model) => (
                            <tr key={model.id}>
                              <td>
                                {model.name}
                              </td>

                              <td>
                                {money(model.input)}
                              </td>

                              <td>
                                {money(model.output)}
                              </td>

                              <td>
                                {model.tier}
                              </td>

                              <td>
                                <a
                                  href={
                                    model.sourceUrl
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Provider rate card ↗
                                </a>
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              {/* SAVE AND SHARE REPORT */}

              <div className="save-panel">
                <div>
                  <div className="eyebrow">
                    03 / SAVE YOUR REPORT
                  </div>

                  <h3>
                    Keep the numbers.

                    <br />

                    <em>
                      Share the upside.
                    </em>
                  </h3>

                  <p>
                    Save a copy and create
                    a public link with contact
                    details removed. Workload
                    names and calculation
                    details will be visible.
                  </p>

                  <p>
                    Reports are stored in USD
                    to preserve the original
                    calculation values.
                  </p>
                </div>

                <div className="save-fields">
                  <input
                    suppressHydrationWarning
                    type="email"
                    aria-label="Work email"
                    placeholder="Work email"
                    autoComplete="email"
                    value={email}
                    disabled={saving}
                    onChange={(event) =>
                      setEmail(
                        event.target.value
                      )
                    }
                  />

                  <input
                    suppressHydrationWarning
                    aria-label="Company name"
                    placeholder="Company (optional)"
                    autoComplete="organization"
                    value={company}
                    disabled={saving}
                    onChange={(event) =>
                      setCompany(
                        event.target.value
                      )
                    }
                  />

                  <button
                    suppressHydrationWarning
                    type="button"
                    className="primary"
                    disabled={saving || busy}
                    onClick={save}
                  >
                    {saving
                      ? "Saving report..."
                      : "Save report ↗"}
                  </button>

                  {saveMessage && (
                    <div
                      className="message"
                      role="status"
                    >
                      {saveMessage}
                    </div>
                  )}

                  {share && (
                    <a
                      className="share-link"
                      href={share}
                    >
                      {share}
                    </a>
                  )}

                  <small>
                    Storage and email require
                    Supabase and Resend
                    configuration.
                  </small>
                </div>
              </div>

              <button
                suppressHydrationWarning
                type="button"
                className="secondary"
                disabled={saving}
                onClick={() => {
                  setReport(null);
                  setShare("");
                  setSaveMessage("");

                  document
                    .getElementById("calculator")
                    ?.scrollIntoView({
                      behavior: "smooth",
                    });
                }}
              >
                ← Edit workload
              </button>
            </section>
          )}
        </>
      )}

      {/* =====================================
          HISTORY SECTION
          Homepage: latest 3 reports
          /history: every saved report
      ====================================== */}

      <section
        className="section history-section"
        id="history"
      >
        {historyOnly && (
          <Link
            className="history-back-link"
            href="/"
          >
            ← Back to homepage
          </Link>
        )}

        <div className="section-head">
          <div>
            <div className="eyebrow">
              {historyOnly
                ? "TOKENWISE / SAVED CALCULATIONS"
                : "04 / CALCULATION HISTORY"}
            </div>

            {historyOnly ? (
              <h1 className="history-page-heading">
                Your calculation

                <br />

                <em>history.</em>
              </h1>
            ) : (
              <h2>
                Track your

                <br />

                <em>AI savings.</em>
              </h2>
            )}
          </div>

          <div className="results-currency">
            <span className="step">
              {history.length} SAVED{" "}

              {history.length === 1
                ? "REPORT"
                : "REPORTS"}
            </span>

            {currencyDropdown(
              "History currency",
              true
            )}
          </div>
        </div>

        <div className="history-toolbar">
          <div>
            <p>
              {historyOnly
                ? "All your saved calculations are available here."
                : "Every successful calculation is automatically added to your browser history."}
            </p>

            <small>
              {historyOnly
                ? "Restore previous workloads, compare savings or delete saved calculations."
                : "View your latest calculations and compare your estimated savings."}
            </small>
          </div>

          {historyOnly &&
            historyReady &&
            history.length > 0 && (
              <button
                suppressHydrationWarning
                type="button"
                className="history-delete"
                onClick={clearHistory}
              >
                Clear all history
              </button>
            )}
        </div>

        {history.length > 0 &&
          exchangeRateInfo()}

        {historyError && (
          <div
            className="message"
            role="status"
          >
            {historyError}
          </div>
        )}

        {/* LOADING STATE */}

        {!historyReady ? (
          <div className="history-empty">
            <p>
              Loading your calculation history...
            </p>
          </div>
        ) : history.length === 0 ? (
          /* EMPTY STATE */

          <div className="history-empty">
            <div className="history-empty-icon">
              ◷
            </div>

            <h3>
              No calculations yet
            </h3>

            <p>
              Calculate your first workload
              to start tracking your AI savings.
            </p>

            <Link
              className="primary"
              href={homeSection("#calculator")}
            >
              Calculate my savings →
            </Link>
          </div>
        ) : (
          <>
            {/* HISTORY CARDS */}

            <div className="history-grid">
              {visibleHistory.map(
                (entry, index) => {
                  const percentage =
                    entry.report.totalCurrent > 0
                      ? Math.round(
                          (
                            entry.report
                              .monthlySavings /
                            entry.report
                              .totalCurrent
                          ) * 100
                        )
                      : 0;

                  return (
                    <article
                      className="history-card"
                      key={entry.id}
                    >
                      <div className="history-card-head">
                        <div>
                          <div className="history-card-label">
                            <small>
                              REPORT{" "}

                              {String(
                                history.length -
                                index
                              ).padStart(
                                2,
                                "0"
                              )}
                            </small>

                            {index === 0 && (
                              <span className="history-latest">
                                LATEST
                              </span>
                            )}
                          </div>

                          <h3>
                            {entry.workloads[0]
                              ?.name ||
                              "Saved calculation"}
                          </h3>

                          <span className="history-date">
                            {new Date(
                              entry.createdAt
                            ).toLocaleString()}
                          </span>

                          <span className="history-workloads">
                            {entry.workloads.length}
                            {" "}

                            {entry.workloads
                              .length === 1
                              ? "workload"
                              : "workloads"}

                            {" "}·{" "}
                            {activeCurrency}
                          </span>
                        </div>

                        <button
                          suppressHydrationWarning
                          type="button"
                          className="history-delete"
                          aria-label={`Delete calculation ${
                            entry.workloads[0]
                              ?.name ||
                            "report"
                          }`}
                          onClick={() =>
                            deleteHistory(
                              entry.id
                            )
                          }
                        >
                          Delete
                        </button>
                      </div>

                      {/* SAVED COST METRICS */}

                      <div className="history-metrics">
                        <div>
                          <small>
                            ORIGINAL COST / MO
                          </small>

                          <strong>
                            {money(
                              entry.report
                                .totalCurrent
                            )}
                          </strong>
                        </div>

                        <div>
                          <small>
                            OPTIMIZED COST / MO
                          </small>

                          <strong>
                            {money(
                              entry.report
                                .totalOptimized
                            )}
                          </strong>
                        </div>

                        <div>
                          <small>
                            MONTHLY SAVINGS
                          </small>

                          <strong className="green">
                            {money(
                              entry.report
                                .monthlySavings
                            )}
                          </strong>
                        </div>

                        <div>
                          <small>
                            ANNUAL SAVINGS
                          </small>

                          <strong className="green">
                            {money(
                              entry.report
                                .annualSavings
                            )}
                          </strong>
                        </div>
                      </div>

                      {/* SAVINGS PROGRESS */}

                      <div className="history-reduction">
                        <div>
                          <span>
                            Estimated cost reduction
                          </span>

                          <b className="green">
                            {percentage}%
                          </b>
                        </div>

                        <div className="history-progress">
                          <div
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  percentage
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      {entry.report.lines.some(
                        (line) =>
                          line.qualityMet === false
                      ) && (
                        <div className="history-quality-warning">
                          Quality requirements
                          need review.
                        </div>
                      )}

                      <button
                        suppressHydrationWarning
                        type="button"
                        className="secondary history-restore"
                        disabled={busy || saving}
                        onClick={() =>
                          restoreHistory(entry)
                        }
                      >
                        Restore calculation ↗
                      </button>
                    </article>
                  );
                }
              )}
            </div>

            {/* VIEW ALL HISTORY BUTTON */}

            {!historyOnly && (
              <div className="view-all-history-container">
                <p className="history-preview-count">
                  Showing{" "}
                  {visibleHistory.length} of{" "}
                  {history.length} saved{" "}

                  {history.length === 1
                    ? "report"
                    : "reports"}
                </p>

                <Link
                  href="/history"
                  className="secondary view-all-history"
                >
                  View all history{" "}

                  ({history.length}){" "}

                  <span>→</span>
                </Link>
              </div>
            )}
          </>
        )}

        <div className="history-privacy">
          ◉ History is stored locally on this
          browser. It is not synchronized across
          devices. Saved report values reflect
          the original calculation. Currency
          conversion uses the latest available
          exchange rates.
        </div>
      </section>

      {/* FAQ — HOME PAGE ONLY */}

      {!historyOnly && (
        <section
          className="section footer-cta"
          id="faq"
        >
          <div className="eyebrow">
            BUILT FOR THE LONG RUN
          </div>

          <h2>
            Spend less on tokens.

            <br />

            <em>
              Build more with AI.
            </em>
          </h2>

          <a
            className="primary"
            href="#calculator"
          >
            Run your free cost audit →
          </a>

          <div className="faq">
            <details>
              <summary>
                Is my data stored?
              </summary>

              <p>
                Calculation history is saved
                locally in your browser.
                The calculator starts empty
                on page reload unless you
                select a saved calculation.
                Online report storage is
                optional and requires
                Supabase configuration.
              </p>
            </details>

            <details>
              <summary>
                How accurate is this?
              </summary>

              <p>
                It is an estimate based on
                displayed token prices and
                your token volumes. Actual
                invoices vary with model
                versions, context tiers,
                caching, tools, retries,
                discounts, taxes and
                provider-specific billing rules.
                Benchmark your tasks before
                switching models.
              </p>
            </details>

            <details>
              <summary>
                Does the AI decide which
                model is cheapest?
              </summary>

              <p>
                No. AI only extracts
                structured workload fields.
                TypeScript code performs
                all cost calculations and
                recommendations.
              </p>
            </details>

            <details>
              <summary>
                Do I need an account?
              </summary>

              <p>
                No account is needed to
                calculate or access local
                calculation history.
                Email is requested only
                when saving reports online.
              </p>
            </details>

            <details>
              <summary>
                What is committed capacity?
              </summary>

              <p>
                Committed capacity generally
                involves a provider agreement
                for a specified amount of usage.
                Any potential discounts require
                confirmed eligibility and pricing
                before they are included in
                new savings estimates.
              </p>
            </details>

            <details>
              <summary>
                Can I access my previous
                calculations?
              </summary>

              <p>
                Yes. Every successful
                calculation is automatically
                added to your local history.

                The homepage displays your
                three most recent reports.

                Select View all history or
                History in the header
                to access all saved reports.
              </p>
            </details>

            <details>
              <summary>
                Is my history available
                on other devices?
              </summary>

              <p>
                Local calculation history
                is specific to the browser
                and website address you use.

                It does not automatically
                synchronize across devices.
              </p>
            </details>

            <details>
              <summary>
                Can I enter workload
                details manually?
              </summary>

              <p>
                Yes. You can manually select
                every workload field or
                describe your workload and
                let Groq AI populate the
                calculator automatically.

                Always review extracted values.
              </p>
            </details>

            <details>
              <summary>
                Which currencies are supported?
              </summary>

              <p>
                TokenWise supports
                15 international currencies:
                USD, INR, EUR, GBP, AED,
                CAD, AUD, JPY, CNY, CHF,
                SGD, SAR, HKD, KRW and NZD.
              </p>
            </details>

            <details>
              <summary>
                Are exchange rates updated
                automatically?
              </summary>

              <p>
                TokenWise requests the latest
                available exchange rates
                when the page loads.

                The last update time is
                displayed alongside your
                results.
              </p>
            </details>

            <details>
              <summary>
                Does changing currency
                affect my savings?
              </summary>

              <p>
                No. All calculations are
                performed internally in
                US dollars.

                Changing currency only
                converts the displayed
                amounts. Your percentage
                savings and original
                calculations remain unchanged.
              </p>
            </details>

            <details>
              <summary>
                What happens if exchange
                rates are unavailable?
              </summary>

              <p>
                TokenWise automatically
                displays prices in USD when
                exchange rates are unavailable.

                Refresh the page to try
                fetching rates again.
              </p>
            </details>
          </div>
        </section>
      )}

      {/* FOOTER */}

      <footer>
        <Link
          className="brand"
          href={historyOnly ? "/" : "#"}
        >
          <span className="brandmark">T</span>

          tokenwise
        </Link>

        <span>
          Independent estimate · Always
          verify provider rate cards
        </span>

        <a
          href="https://www.exchangerate-api.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Exchange rates by ExchangeRate-API
        </a>

        <span>© 2026 TokenWise</span>
      </footer>
    </main>
  );
}