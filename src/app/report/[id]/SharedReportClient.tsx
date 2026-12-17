"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import type { Report } from "@/lib/types";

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

// ==========================================
// STORAGE CONFIGURATION
// ==========================================

const STORAGE_KEY = "tokenwise-currency";

// ==========================================
// SHARED REPORT COMPONENT
// ==========================================

export default function SharedReportClient({
  report: x,
}: {
  report: Report;
}) {
  // ==========================================
  // CURRENCY STATE
  // ==========================================

  const [currency, setCurrency] =
    useState<CurrencyCode>(
      DEFAULT_CURRENCY
    );

  const [rates, setRates] =
    useState<ExchangeRates>(
      DEFAULT_RATES
    );

  const [loading, setLoading] =
    useState(true);

  const [rateError, setRateError] =
    useState("");

  const [updatedAt, setUpdatedAt] =
    useState<string | null>(null);

  // ==========================================
  // LOAD SAVED CURRENCY PREFERENCE
  // ==========================================

  useEffect(() => {
    try {
      const saved =
        window.localStorage.getItem(
          STORAGE_KEY
        );

      if (
        saved &&
        isCurrencyCode(saved)
      ) {
        setCurrency(saved);
      }
    } catch {
      // Continue using USD.
    }
  }, []);

  // ==========================================
  // FETCH EXCHANGE RATES
  // ==========================================

  useEffect(() => {
    const controller =
      new AbortController();

    async function loadRates() {
      setLoading(true);

      setRateError("");

      try {
        const response = await fetch(
          "/api/currency",
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load exchange rates."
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
            "Exchange rates unavailable."
          );
        }

        const validRates: ExchangeRates = {
          USD: 1,
        };

        for (const item of CURRENCIES) {
          const rate =
            data.rates[item.code];

          if (
            typeof rate === "number" &&
            Number.isFinite(rate) &&
            rate > 0
          ) {
            validRates[item.code] = rate;
          }
        }

        if (
          controller.signal.aborted
        ) {
          return;
        }

        if (
          Object.keys(validRates).length === 1
        ) {
          throw new Error(
            "No conversion rates available."
          );
        }

        setRates(validRates);

        setUpdatedAt(
          typeof data.updatedAt === "string"
            ? data.updatedAt
            : null
        );
      } catch {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        setRates(DEFAULT_RATES);

        setUpdatedAt(null);

        setRateError(
          "Exchange rates are unavailable. Prices are displayed in USD."
        );
      } finally {
        if (
          !controller.signal.aborted
        ) {
          setLoading(false);
        }
      }
    }

    void loadRates();

    return () =>
      controller.abort();
  }, []);

  // ==========================================
  // ACTIVE DISPLAY CURRENCY
  // ==========================================

  const activeCurrency: CurrencyCode =
    !loading &&
    !rateError &&
    typeof rates[currency] === "number"
      ? currency
      : "USD";

  const exchangeRate =
    rates[activeCurrency] ?? 1;

  // ==========================================
  // CHANGE CURRENCY
  // ==========================================

  function changeCurrency(
    value: string
  ) {
    if (
      !isCurrencyCode(value)
    ) {
      return;
    }

    if (
      value !== "USD" &&
      (
        loading ||
        !!rateError ||
        !rates[value]
      )
    ) {
      return;
    }

    setCurrency(value);

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        value
      );
    } catch {
      // Continue without saving preference.
    }
  }

  // ==========================================
  // FORMAT CURRENCY
  // ==========================================

  function money(amount: number) {
    return formatCurrency(
      amount,
      activeCurrency,
      rates
    );
  }

  function usd(amount: number) {
    return formatCurrency(
      amount,
      "USD",
      DEFAULT_RATES
    );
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
          changeCurrency(
            event.target.value
          )
        }
      >
        {CURRENCIES.map((item) => (
          <option
            key={item.code}
            value={item.code}
            disabled={
              item.code !== "USD" &&
              (
                loading ||
                !!rateError ||
                !rates[item.code]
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
  // REPORT SAVINGS
  // ==========================================

  // Preserve saved report values.
  // Do not recalculate historical reports
  // using today's provider pricing.

  const monthlySavings =
    Number.isFinite(x.monthlySavings)
      ? Math.max(
          0,
          x.monthlySavings
        )
      : Math.max(
          0,
          x.totalCurrent -
          x.totalOptimized
        );

  const annualSavings =
    Number.isFinite(x.annualSavings)
      ? Math.max(
          0,
          x.annualSavings
        )
      : monthlySavings * 12;

  const reduction =
    x.totalCurrent > 0
      ? (
          monthlySavings /
          x.totalCurrent
        ) * 100
      : 0;

  // ==========================================
  // HISTORICAL REPORT COMPATIBILITY
  // ==========================================

  const hasLegacyResults =
    x.lines.some(
      (line) =>
        typeof line.qualityMet !== "boolean"
    );

  const hasQualityWarning =
    x.lines.some(
      (line) =>
        line.qualityMet === false
    );

  const hasHistoricalAssumptions =
    x.lines.some(
      (line) =>
        line.routing > 0 ||
        line.capacity > 0
    );

  const reportDate =
    typeof x.createdAt === "string" &&
    Number.isFinite(
      Date.parse(x.createdAt)
    )
      ? new Date(x.createdAt)
          .toISOString()
          .slice(0, 10)
      : null;

  // ==========================================
  // SHARED REPORT UI
  // ==========================================

  return (
    <>
      {/* ====================================
          NAVIGATION
      ===================================== */}

      <nav
        className="nav"
        aria-label="Main navigation"
      >
        <Link
          href="/"
          className="brand"
        >
          <span className="brandmark">
            T
          </span>

          tokenwise
        </Link>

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
            href="/#calculator"
            className="navcta"
          >
            Calculate your savings{" "}

            <span>↗</span>
          </Link>
        </div>
      </nav>

      {/* ====================================
          SHARED REPORT
      ===================================== */}

      <main className="section shared-report">
        <div className="section-head">
          <div>
            <div className="eyebrow">
              <span className="pulse" />

              TOKENWISE / SHARED REPORT
            </div>

            <h2>
              LLM cost <em>audit.</em>
            </h2>

            <p className="shared-report-description">
              Public report · Private contact
              details are not displayed.
            </p>

            {reportDate && (
              <p className="pricing-update">
                Report created: {reportDate}
              </p>
            )}
          </div>

          <div className="results-currency">
            <span className="step">
              DISPLAY CURRENCY
            </span>

            {currencyDropdown(
              "Report display currency",
              true
            )}
          </div>
        </div>

        {/* ====================================
            HISTORICAL REPORT NOTICE
        ===================================== */}

        <div className="note">
          This report displays saved calculation
          values. Model prices and savings
          estimates may have changed since
          the report was created.
        </div>

        {/* ====================================
            LEGACY REPORT WARNING
        ===================================== */}

        {hasLegacyResults && (
          <div className="honest">
            This report contains results from
            an earlier calculation format.
            Detailed quality validation was
            not recorded for every workload.
            Run a new calculation to use the
            latest optimization engine.
          </div>
        )}

        {/* ====================================
            HISTORICAL SAVINGS ASSUMPTIONS
        ===================================== */}

        {hasHistoricalAssumptions && (
          <div className="honest">
            This saved report includes historical
            routing or committed-capacity
            estimates. These savings require
            separate eligibility validation.
            New TokenWise calculations do not
            automatically assume these discounts.
          </div>
        )}

        {/* ====================================
            QUALITY WARNING SUMMARY
        ===================================== */}

        {hasQualityWarning && (
          <div
            className="quality-warning"
            role="alert"
          >
            <b>
              Quality requirements need review
            </b>

            <p>
              One or more workloads have no
              affordable model that satisfies
              the requested quality tier.
              Review the individual workload
              warnings below.
            </p>
          </div>
        )}

        {/* ====================================
            EXCHANGE RATE INFORMATION
        ===================================== */}

        <div
          className="exchange-rate-info"
          role="status"
        >
          <div className="exchange-rate-main">
            <span className="exchange-rate-dot" />

            <div>
              <b>
                {loading
                  ? "Loading exchange rates..."
                  : rateError
                    ? rateError
                    : activeCurrency !== currency
                      ? "Selected currency unavailable. Showing USD."
                      : `1 USD = ${exchangeRate.toLocaleString(
                          "en-US",
                          {
                            maximumFractionDigits: 6,
                          }
                        )} ${activeCurrency}`}
              </b>

              <small>
                {updatedAt
                  ? `Rates updated: ${new Date(
                      updatedAt
                    ).toLocaleString()}`
                  : "Base calculation currency: USD"}
              </small>

              <small>
                Currency conversions are
                indicative estimates.
                Actual payment rates may vary.
              </small>
            </div>
          </div>

          <a
            href="https://www.exchangerate-api.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Exchange rate source ↗
          </a>
        </div>

        {/* ====================================
            REPORT METRICS
        ===================================== */}

        <div className="metrics">
          <div className="metric">
            <small>
              CURRENT MONTHLY SPEND
            </small>

            <strong>
              {money(x.totalCurrent)}
            </strong>

            <span>
              Original workload cost
            </span>

            {activeCurrency !== "USD" && (
              <span>
                Original:{" "}

                {usd(x.totalCurrent)}

                {" "}USD
              </span>
            )}
          </div>

          <div className="metric highlight">
            <small>
              OPTIMIZED MONTHLY SPEND
            </small>

            <strong className="green">
              {money(
                x.totalOptimized
              )}
            </strong>

            <span>
              Saved optimized estimate
            </span>

            {activeCurrency !== "USD" && (
              <span>
                Original:{" "}

                {usd(x.totalOptimized)}

                {" "}USD
              </span>
            )}
          </div>

          <div className="metric">
            <small>
              ESTIMATED ANNUAL SAVINGS
            </small>

            <strong className="green">
              {money(annualSavings)}
            </strong>

            <span>
              Assuming unchanged monthly usage
            </span>

            {activeCurrency !== "USD" && (
              <span>
                Original:{" "}

                {usd(annualSavings)}

                {" "}USD
              </span>
            )}
          </div>
        </div>

        {/* ====================================
            SAVINGS SUMMARY
        ===================================== */}

        <div className="shared-savings-summary">
          <div>
            <small>
              ESTIMATED MONTHLY SAVINGS
            </small>

            <strong>
              {money(monthlySavings)}
            </strong>

            {activeCurrency !== "USD" && (
              <span>
                {usd(monthlySavings)}

                {" "}USD
              </span>
            )}
          </div>

          <div className="shared-reduction">
            <strong>
              {reduction.toFixed(1)}%
            </strong>

            <span>
              Estimated cost reduction
            </span>
          </div>
        </div>

        {/* ====================================
            OPTIMIZATION BREAKDOWN
        ===================================== */}

        {x.levers && (
          <div className="panel shared-levers">
            <div className="panel-title">
              <b>
                Where savings come from
              </b>

              <small>
                Saved report estimates
                · {activeCurrency}
              </small>
            </div>

            {Object.entries(
              x.levers
            ).map(([key, value]) => {
              const label =
                key === "downgrade"
                  ? "Model optimization"
                  : key === "capacity"
                    ? "Committed capacity"
                    : key.charAt(0).toUpperCase() +
                      key.slice(1);

              return (
                <div
                  className="lever"
                  key={key}
                >
                  <div>
                    <span>
                      {label}
                    </span>

                    <b>
                      {money(value)}
                    </b>
                  </div>

                  <div className="track">
                    <i
                      style={{
                        width: `${
                          monthlySavings > 0
                            ? Math.min(
                                100,
                                Math.max(
                                  0,
                                  (
                                    value /
                                    monthlySavings
                                  ) * 100
                                )
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}

            <small className="disclaimer">
              Cache hits, batch eligibility,
              model performance and provider
              discounts may vary. Historical
              estimates are preserved without
              recalculating the saved report.
            </small>
          </div>
        )}

        {/* ====================================
            WORKLOAD BREAKDOWN
        ===================================== */}

        <div className="shared-workloads-heading">
          <div className="eyebrow">
            WORKLOAD BREAKDOWN
          </div>

          <h3>
            Optimization recommendations
          </h3>
        </div>

        {x.lines.map((line, index) => {
          const qualityFailed =
            line.qualityMet === false;

          const lineSavings = Math.max(
            0,
            line.current -
            line.optimized
          );

          return (
            <div
              className="line-result"
              key={
                line.workload.id ??
                index
              }
            >
              {/* WORKLOAD INFORMATION */}

              <div className="line-result-head">
                <div>
                  <small>
                    WORKLOAD{" "}

                    {String(
                      index + 1
                    ).padStart(2, "0")}
                  </small>

                  <h3>
                    {line.workload.name}
                  </h3>

                  <span>
                    {line.workload.requests.toLocaleString(
                      "en-US"
                    )}

                    {" "}requests / month
                  </span>

                  <span className="shared-quality-label">
                    Required quality:{" "}

                    {line.workload.quality}
                  </span>
                </div>

                <div className="saving">
                  {money(lineSavings)}

                  <small>
                    MONTHLY SAVINGS
                  </small>
                </div>
              </div>

              {/* QUALITY VALIDATION */}

              {qualityFailed && (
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
                    The existing model is
                    retained in this estimate.
                    Review the quality
                    requirement before
                    switching providers or models.
                  </small>
                </div>
              )}

              {line.qualityMet === true && (
                <div className="shared-quality-status">
                  ✓ Matches the requested
                  estimated quality tier
                </div>
              )}

              {/* MODEL COMPARISON */}

              <div className="compare">
                <div>
                  <small>
                    CURRENT MODEL
                  </small>

                  <span>
                    {line.workload.provider}
                  </span>

                  <b>
                    {line.workload.modelId}
                  </b>

                  <strong>
                    {money(
                      line.current
                    )}
                  </strong>
                </div>

                <div className="arrow">
                  →
                </div>

                <div>
                  <small>
                    {qualityFailed
                      ? "RETAINED MODEL"
                      : "RECOMMENDED MODEL"}
                  </small>

                  <span>
                    {line.chosen.provider}
                  </span>

                  <b>
                    {line.chosen.name}
                  </b>

                  <strong className="green">
                    {money(
                      line.optimized
                    )}
                  </strong>
                </div>
              </div>

              <p className="reason">
                Estimated savings depend on
                workload characteristics,
                model suitability, caching
                and batch eligibility.
                Validate model performance
                against your own evaluation
                set before changing production
                workloads.
              </p>
            </div>
          );
        })}

        {/* ====================================
            REPORT DISCLAIMER
        ===================================== */}

        <div className="honest">
          All original calculations are
          stored in USD. Currency conversions
          are for display purposes only.

          Actual API charges, token usage,
          model quality and exchange rates
          may vary. This report is an estimate,
          not a provider quote or guaranteed
          savings commitment.
        </div>

        {/* ====================================
            CALL TO ACTION
        ===================================== */}

        <div className="shared-report-cta">
          <div>
            <div className="eyebrow">
              OPTIMIZE YOUR OWN WORKLOAD
            </div>

            <h2>
              Ready to{" "}

              <em>spend smarter?</em>
            </h2>

            <p>
              Calculate your LLM costs and
              discover potential savings
              with TokenWise.
            </p>
          </div>

          <Link
            href="/#calculator"
            className="primary"
          >
            Calculate my savings{" "}

            <span>↗</span>
          </Link>
        </div>
      </main>

      {/* ====================================
          FOOTER
      ===================================== */}

      <footer>
        <Link
          href="/"
          className="brand"
        >
          <span className="brandmark">
            T
          </span>

          tokenwise
        </Link>

        <span>
          LLM Cost Optimizer
          · Estimated pricing
        </span>

        <a
          href="https://www.exchangerate-api.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Rates by ExchangeRate-API
        </a>

        <span>
          © 2026 TokenWise
        </span>
      </footer>
    </>
  );
}