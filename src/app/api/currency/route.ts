
import { NextResponse } from "next/server";

import {
  CURRENCIES,
  DEFAULT_RATES,
} from "@/lib/currency";

import type {
  CurrencyResponse,
  ExchangeRates,
} from "@/lib/currency";

// ==========================================
// EXCHANGE RATE API
// ==========================================

const API_URL =
  "https://open.er-api.com/v6/latest/USD";

// ==========================================
// FETCH EXCHANGE RATES
// ==========================================

export async function GET() {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    10000
  );

  try {
    const response = await fetch(API_URL, {
      signal: controller.signal,

      next: {
        revalidate: 3600,
      },

      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        "Exchange rate provider unavailable"
      );
    }

    const data = await response.json();

    if (
      data.result !== "success" ||
      data.base_code !== "USD" ||
      !data.rates
    ) {
      throw new Error(
        "Invalid exchange rate response"
      );
    }

    const rates: ExchangeRates = {
      USD: 1,
    };

    // Return only our 15 supported currencies.

    for (const currency of CURRENCIES) {
      const rate = data.rates[currency.code];

      if (
        typeof rate === "number" &&
        Number.isFinite(rate) &&
        rate > 0
      ) {
        rates[currency.code] = rate;
      }
    }

    const updatedAt =
      typeof data.time_last_update_unix === "number"
        ? new Date(
            data.time_last_update_unix * 1000
          ).toISOString()
        : null;

    const result: CurrencyResponse = {
      base: "USD",
      rates,
      updatedAt,
      source: "ExchangeRate-API",
      fallback: false,
    };

    return NextResponse.json(result, {
      headers: {
        "Cache-Control":
          "public, s-maxage=3600, stale-while-revalidate=600",
      },
    });

  } catch (error) {
    console.error(
      "Currency API error:",
      error
    );

    const fallback: CurrencyResponse = {
      base: "USD",
      rates: DEFAULT_RATES,
      updatedAt: null,
      source: "USD fallback",
      fallback: true,
    };

    return NextResponse.json(fallback, {
      headers: {
        "Cache-Control": "no-store",
      },
    });

  } finally {
    clearTimeout(timeout);
  }
}
