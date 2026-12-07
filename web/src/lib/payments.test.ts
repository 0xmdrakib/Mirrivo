import { describe, expect, it } from "vitest";
import {
  canReconcilePayment,
  canRefreshPaymentQuote,
  canRetryExpiredPayment,
  paymentAmountMatches,
  paymentCurrencyMatches,
  paymentExpiry,
  paymentReceivedAmountCovers,
  quoteDestinationMatches,
  shouldApplyPaymentGrant,
  stablecoinOptions,
} from "@/lib/payments";

describe("payment grant rules", () => {
  it("grants only on the final finished status", () => {
    expect(shouldApplyPaymentGrant("waiting", null)).toBe(false);
    expect(shouldApplyPaymentGrant("partially_paid", null)).toBe(false);
    expect(shouldApplyPaymentGrant("failed", null)).toBe(false);
    expect(shouldApplyPaymentGrant("finished", null)).toBe(true);
  });

  it("treats duplicate finished callbacks as idempotent", () => {
    expect(shouldApplyPaymentGrant("finished", new Date())).toBe(false);
  });

  it("allows an ungranted finished payment to recover through reconciliation", () => {
    expect(canReconcilePayment("finished", null)).toBe(true);
    expect(canReconcilePayment("finished", new Date())).toBe(false);
    expect(canReconcilePayment("expired", null)).toBe(true);
    expect(canReconcilePayment("partially_paid", null)).toBe(true);
    expect(canReconcilePayment("refunded", null)).toBe(false);
    expect(canReconcilePayment("waiting", null)).toBe(true);
  });

  it("opens a 20-minute window for regular-rate Base and BSC payments", () => {
    const created = new Date("2026-07-20T12:00:00Z");
    const expiry = "2026-07-20T12:20:00.000Z";
    expect(paymentExpiry({ created_at: created.toISOString(), pay_currency: "usdcbase" }, created.getTime()).toISOString()).toBe(expiry);
    expect(paymentExpiry({ created_at: "invalid", pay_currency: "usdtbsc" }, created.getTime()).toISOString()).toBe(expiry);
    expect(paymentExpiry({ created_at: "2026-07-20T12:05:00Z" }, created.getTime()).toISOString()).toBe(expiry);
  });

  it("honors an earlier provider deadline and caps later deadlines at 20 minutes", () => {
    const now = Date.parse("2026-07-20T12:00:00Z");
    const earlier = "2026-07-20T12:08:00.000Z";
    const later = "2026-07-27T12:00:00.000Z";
    expect(paymentExpiry({ expiration_estimate_date: later, valid_until: earlier }, now).toISOString()).toBe(earlier);
    expect(paymentExpiry({ expiration_estimate_date: earlier, valid_until: "invalid" }, now).toISOString()).toBe(earlier);
    expect(paymentExpiry({ valid_until: later }, now).toISOString()).toBe("2026-07-20T12:20:00.000Z");
  });

  it("only refreshes an expired quote on the same open payable order", () => {
    const now = new Date("2026-07-20T12:20:00Z");
    const row = { status: "waiting", payAddress: "payment-address", providerPaymentId: "123", paymentExpiresAt: now };
    expect(canRefreshPaymentQuote(row, now)).toBe(true);
    expect(canRefreshPaymentQuote({ ...row, paymentExpiresAt: null }, now)).toBe(true);
    expect(canRefreshPaymentQuote({ ...row, paymentExpiresAt: new Date(now.getTime() + 1) }, now)).toBe(false);
    expect(canRefreshPaymentQuote({ ...row, status: "expired" }, now)).toBe(false);
    expect(canRefreshPaymentQuote({ ...row, status: "confirming" }, now)).toBe(false);
    expect(canRefreshPaymentQuote({ ...row, payAddress: null }, now)).toBe(false);
  });

  it("allows a new attempt only for expired payments with no detected transfer", () => {
    expect(canRetryExpiredPayment("expired", { actually_paid: "0" })).toBe(true);
    expect(canRetryExpiredPayment("expired", null)).toBe(true);
    expect(canRetryExpiredPayment("expired", { actually_paid: "0.001" })).toBe(false);
    expect(canRetryExpiredPayment("expired", { payin_hash: "detected-transfer" })).toBe(false);
    expect(canRetryExpiredPayment("expired", { actually_paid: "unknown" })).toBe(false);
    expect(canRetryExpiredPayment("waiting", { actually_paid: 0 })).toBe(false);
    expect(canRetryExpiredPayment("partially_paid", { actually_paid: 0 })).toBe(false);
  });

  it("rejects a renewed quote that changes the address, network, or destination tag", () => {
    const payment = { payAddress: "original-address", payCurrency: "usdcbase", payinExtraId: "0123" };
    expect(quoteDestinationMatches({}, payment)).toBe(true);
    expect(quoteDestinationMatches({ pay_address: "original-address", pay_currency: "USDCBASE", payin_extra_id: "0123" }, payment)).toBe(true);
    expect(quoteDestinationMatches({ pay_address: "new-address" }, payment)).toBe(false);
    expect(quoteDestinationMatches({ pay_currency: "usdceth" }, payment)).toBe(false);
    expect(quoteDestinationMatches({ payin_extra_id: null }, payment)).toBe(false);
    expect(quoteDestinationMatches({ payin_extra_id: "123" }, payment)).toBe(false);
  });

  it("rejects a mismatched currency or order amount", () => {
    expect(paymentAmountMatches({ price_currency: "usd", price_amount: 20 }, 2000)).toBe(true);
    expect(paymentAmountMatches({ price_currency: "usd", price_amount: 19 }, 2000)).toBe(false);
    expect(paymentAmountMatches({ price_currency: "eur", price_amount: 20 }, 2000)).toBe(false);
  });

  it("requires the selected crypto ticker to match exactly", () => {
    expect(paymentCurrencyMatches({ pay_currency: "USDTTRC20" }, "usdttrc20")).toBe(true);
    expect(paymentCurrencyMatches({ pay_currency: "usdterc20" }, "usdttrc20")).toBe(false);
    expect(paymentCurrencyMatches({ pay_currency: "usdttrc20" }, null)).toBe(false);
  });

  it("requires an explicit fully paid final amount", () => {
    expect(paymentReceivedAmountCovers({ actually_paid: "20" }, "20")).toBe(true);
    expect(paymentReceivedAmountCovers({ actually_paid: "19.99" }, "20")).toBe(false);
    expect(paymentReceivedAmountCovers({}, "20")).toBe(false);
    expect(paymentReceivedAmountCovers({}, null)).toBe(false);
  });

  it("filters and labels only USDT and USDC networks", () => {
    expect(stablecoinOptions([
      "btc",
      "usdttrc20",
      "usdterc20",
      { code: "usdcmatic", network: "Polygon" },
      "usdcsol",
    ])).toEqual([
      { code: "usdterc20", asset: "USDT", network: "Ethereum (ERC-20)", label: "USDT - Ethereum (ERC-20)" },
      { code: "usdcsol", asset: "USDC", network: "Solana", label: "USDC - Solana" },
      { code: "usdcmatic", asset: "USDC", network: "Polygon", label: "USDC - Polygon" },
      { code: "usdttrc20", asset: "USDT", network: "Tron (TRC-20)", label: "USDT - Tron (TRC-20)" },
    ]);
  });

  it("prioritizes Base, BSC, and Ethereum across both checkout assets", () => {
    const options = stablecoinOptions([
      "usdcalgo",
      "usdcavaxc",
      { code: "usdtvariant", network_name: "BNB Smart Chain (BEP-20)" },
      { code: "usdceth", network: "eth" },
      "USDTBASE",
      "usdtbase",
      "usdcbsc",
      "usdcsol",
    ]);

    expect(options.map(({ code }) => code)).toEqual([
      "usdtbase", "usdcbsc", "usdtvariant", "usdceth", "usdcsol", "usdcalgo", "usdcavaxc",
    ]);
  });
});
