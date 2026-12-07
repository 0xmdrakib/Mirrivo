"use client";

import {
  CalendarDays,
  Check,
  Clipboard,
  Clock3,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  LoaderCircle,
  LockKeyhole,
  Network,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import QRCode from "qrcode";
import type { EmbeddedPayment as Payment } from "@/lib/payments";
import { planPrices } from "@/lib/site";

type License = {
  id: string;
  plan: string;
  status: string;
  expires_at: string | null;
  maskedKey: string;
  lease: {
    deviceId: string;
    appVersion: string | null;
    machineInfo: unknown;
    lastHeartbeatAt: string;
    leaseExpiresAt: string;
    online: boolean;
  } | null;
} | null;

type CurrencyOption = {
  code: string;
  asset: "USDT" | "USDC";
  network: string;
  label: string;
};

type PaymentAction = "status" | "quote" | "retry";

const TERMINAL_PAYMENT_STATUSES = [
  "finished",
  "partially_paid",
  "failed",
  "refunded",
  "expired",
  "cancelled",
  "canceled",
];

export function PortalClient({
  license,
  payments,
  downloadUrl,
  sourceUrl,
}: {
  license: License;
  payments: Payment[];
  downloadUrl: string;
  sourceUrl: string;
}) {
  const router = useRouter();
  const [revealedKey, setRevealedKey] = useState("");
  const [keyVisible, setKeyVisible] = useState(false);
  const [redeemValue, setRedeemValue] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyOption[]>([]);
  const [checkoutState, setCheckoutState] = useState<{ plan: "annual" | "lifetime"; payment?: Payment } | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState("");
  const [copied, setCopied] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentAction, setPaymentAction] = useState<PaymentAction | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const paymentRequest = useRef<AbortController | null>(null);
  const checkoutOpen = Boolean(checkoutState);
  const openPaymentId = checkoutState?.payment?.id;
  const openPaymentStatus = checkoutState?.payment?.status;

  function showError(error: unknown) {
    setNotice({ message: error instanceof Error ? error.message : "Something went wrong.", error: true });
  }

  async function request(path: string, init?: RequestInit) {
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed.");
    return data;
  }

  async function revealKey() {
    if (keyVisible) {
      setKeyVisible(false);
      return;
    }
    setBusy("key");
    try {
      if (!revealedKey) {
        const data = await request("/api/portal/license-key");
        setRevealedKey(data.key);
      }
      setKeyVisible(true);
    } catch (error) {
      showError(error);
    } finally {
      setBusy("");
    }
  }

  async function copyKey() {
    try {
      let value = revealedKey;
      if (!value) {
        const data = await request("/api/portal/license-key");
        value = data.key;
        setRevealedKey(value);
      }
      await navigator.clipboard.writeText(value);
      setNotice({ message: "License key copied." });
    } catch (error) {
      showError(error);
    }
  }

  async function choosePaymentNetwork(plan: "annual" | "lifetime", preferredCurrency?: string | null, signal?: AbortSignal) {
    const data = await request("/api/payments/currencies", { signal });
    if (signal?.aborted) return;
    const nextCurrencies = data.currencies as CurrencyOption[];
    const preferred = nextCurrencies.find((currency) => currency.code === preferredCurrency);
    setCurrencies(nextCurrencies);
    setSelectedCurrency(preferred?.code || nextCurrencies[0]?.code || "");
    setCheckoutState({ plan });
  }

  async function openCheckout(plan: "annual" | "lifetime") {
    setBusy(`currencies-${plan}`);
    setNotice(null);
    try {
      await choosePaymentNetwork(plan);
    } catch (error) {
      showError(error);
    } finally {
      setBusy("");
    }
  }

  function resumeCheckout(payment: Payment) {
    setCheckoutState({ plan: payment.plan as "annual" | "lifetime", payment });
    setCheckoutError("");
    setNotice(null);
  }

  async function createCheckout() {
    if (!checkoutState || !selectedCurrency) return;
    setBusy("checkout-create");
    setCheckoutError("");
    try {
      const data = await request("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ plan: checkoutState.plan, payCurrency: selectedCurrency }),
      });
      setCheckoutState((current) => current === checkoutState ? { ...current, payment: data.payment } : current);
      router.refresh();
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Could not create the payment.");
    } finally {
      setBusy("");
    }
  }

  function closeCheckout() {
    setCheckoutState(null);
    setCurrencies([]);
    setCopied("");
    setCheckoutError("");
    setPaymentAction(null);
    paymentRequest.current?.abort();
    paymentRequest.current = null;
  }

  async function copyPaymentValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Could not copy this value.");
    }
  }

  useEffect(() => {
    if (!checkoutOpen || !dialog.current) return;
    const element = dialog.current;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [checkoutOpen]);

  async function updatePayment(action: PaymentAction, manual = true) {
    if (!checkoutState?.payment || (paymentRequest.current && (!manual || paymentAction))) return;
    const { payment, plan } = checkoutState;
    paymentRequest.current?.abort();
    const controller = new AbortController();
    paymentRequest.current = controller;
    if (manual) {
      setCheckoutError("");
      setPaymentAction(action);
    }
    try {
      const endpoint = `/api/payments/${payment.id}${action === "quote" ? "/refresh-quote" : manual ? "?check=1" : ""}`;
      const data = await request(endpoint, {
        method: action === "quote" ? "POST" : "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const next = data.payment as Payment;
      setCheckoutState((current) => current?.payment?.id === payment.id ? { ...current, payment: next } : current);
      if (action === "retry" && next.canRetry) {
        await choosePaymentNetwork(plan, next.payCurrency, controller.signal);
        if (!controller.signal.aborted) {
          setCopied("");
          dialog.current?.querySelector<HTMLButtonElement>("header button")?.focus();
        }
        return;
      }
      if (next.status === "finished" && payment.status !== "finished") {
        setNotice({ message: "Payment confirmed. Your access is now active." });
      }
      if (manual || next.status !== payment.status || next.expiresAt !== payment.expiresAt) router.refresh();
    } catch (error) {
      if (!controller.signal.aborted && manual) {
        setCheckoutError(error instanceof Error ? error.message : "Could not update the payment.");
      }
    } finally {
      if (paymentRequest.current === controller) {
        paymentRequest.current = null;
        if (manual) setPaymentAction(null);
      }
    }
  }

  const pollPayment = useEffectEvent(() => { void updatePayment("status", false); });
  useEffect(() => {
    if (!openPaymentId || !openPaymentStatus || TERMINAL_PAYMENT_STATUSES.includes(openPaymentStatus)) return;
    const first = window.setTimeout(pollPayment, 0);
    const timer = window.setInterval(pollPayment, 6000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [openPaymentId, openPaymentStatus]);

  async function redeem() {
    setBusy("redeem");
    setNotice(null);
    try {
      await request("/api/portal/redeem", {
        method: "POST",
        body: JSON.stringify({ code: redeemValue }),
      });
      setRedeemValue("");
      setNotice({ message: "Access code applied." });
      router.refresh();
    } catch (error) {
      showError(error);
    } finally {
      setBusy("");
    }
  }

  async function releaseDevice() {
    setBusy("release");
    try {
      await request("/api/portal/release-device", { method: "POST", body: "{}" });
      setNotice({ message: "Active computer released." });
      router.refresh();
    } catch (error) {
      showError(error);
    } finally {
      setBusy("");
    }
  }

  const licenseKey = keyVisible ? revealedKey : license?.maskedKey || "No license assigned";
  const active = license?.status === "active";

  return (
    <div className="portal-stack">
      <section className="page-heading">
        <div>
          <span className="eyebrow">Account overview</span>
          <h1>Mirrivo access</h1>
          <p>Your official build, license state, and active computer.</p>
        </div>
        <a className="button primary" href={downloadUrl} target="_blank" rel="noreferrer">
          <Download size={16} />
          Download for Windows
        </a>
      </section>

      {notice ? (
        <div className={`notice-bar${notice.error ? " error" : ""}`}>
          {notice.error ? <LockKeyhole size={16} /> : <Check size={16} />}
          {notice.message}
        </div>
      ) : null}

      <section className="metric-strip">
        <div>
          <span className={`metric-icon ${active ? "green" : "amber"}`}>
            <ShieldCheck size={18} />
          </span>
          <span>
            <small>License</small>
            <strong>{license ? capitalize(license.status) : "Not assigned"}</strong>
          </span>
        </div>
        <div>
          <span className="metric-icon blue">
            <CalendarDays size={18} />
          </span>
          <span>
            <small>Plan</small>
            <strong>{license ? (license.plan === "lifetime" ? "Lifetime" : "Annual") : "None"}</strong>
          </span>
        </div>
        <div>
          <span className="metric-icon coral">
            <Clock3 size={18} />
          </span>
          <span>
            <small>Access until</small>
            <strong>
              {license?.plan === "lifetime"
                ? "Never expires"
                : license?.expires_at
                  ? shortDate(license.expires_at)
                  : "No active term"}
            </strong>
          </span>
        </div>
        <div>
          <span className="metric-icon violet">
            <Laptop size={18} />
          </span>
          <span>
            <small>Computer</small>
            <strong>{license?.lease?.online ? "Online now" : "Available"}</strong>
          </span>
        </div>
      </section>

      <div className="portal-grid">
        <section className="surface license-surface" id="license">
          <div className="surface-heading">
            <div>
              <span className="eyebrow">Desktop activation</span>
              <h2>License key</h2>
            </div>
            <span className={`status-chip ${active ? "success" : "neutral"}`}>
              {license ? capitalize(license.status) : "No access"}
            </span>
          </div>
          <div className="license-key-field">
            <KeyRound size={18} />
            <code>{licenseKey}</code>
            <button className="icon-button" onClick={revealKey} disabled={!license || busy === "key"} title={keyVisible ? "Hide key" : "Reveal key"}>
              {busy === "key" ? <LoaderCircle className="spin" size={16} /> : keyVisible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <button className="icon-button" onClick={copyKey} disabled={!license} title="Copy key">
              <Copy size={16} />
            </button>
          </div>
          <div className="device-block">
            <div className="device-main">
              <span className={`device-state ${license?.lease?.online ? "online" : ""}`}>
                <Laptop size={20} />
              </span>
              <span>
                <strong>{license?.lease ? deviceName(license.lease.machineInfo) : "No active computer"}</strong>
                <small>
                  {license?.lease
                    ? `${license.lease.appVersion ? `Mirrivo ${license.lease.appVersion}` : "Mirrivo"} · last seen ${relativeTime(license.lease.lastHeartbeatAt)}`
                    : "This key can be activated on a computer."}
                </small>
              </span>
            </div>
            {license?.lease ? (
              <button className="button secondary danger" onClick={releaseDevice} disabled={busy === "release"}>
                {busy === "release" ? <LoaderCircle className="spin" size={15} /> : <Unplug size={15} />}
                Release
              </button>
            ) : null}
          </div>
        </section>

        <section className="surface plans-surface" id="purchase">
          <div className="surface-heading">
            <div>
              <span className="eyebrow">Hosted access</span>
              <h2>Choose a plan</h2>
            </div>
            <Sparkles size={18} />
          </div>
          <button className="plan-row" id="annual" onClick={() => openCheckout("annual")} disabled={busy.startsWith("checkout") || busy.startsWith("currencies")}>
            <span className="plan-mark annual"><RefreshCw size={18} /></span>
            <span>
              <strong>365 days</strong>
              <small>Starts after your current annual expiry</small>
            </span>
            <b>${planPrices.annual / 100}</b>
          </button>
          <button className="plan-row featured" id="lifetime" onClick={() => openCheckout("lifetime")} disabled={busy.startsWith("checkout") || busy.startsWith("currencies")}>
            <span className="plan-mark lifetime"><Sparkles size={18} /></span>
            <span>
              <strong>Lifetime</strong>
              <small>Permanent hosted access for this account</small>
            </span>
            <b>${planPrices.lifetime / 100}</b>
          </button>
          <div className="redeem-box">
            <label htmlFor="redeemCode">Access code</label>
            <div>
              <Clipboard size={16} />
              <input
                id="redeemCode"
                value={redeemValue}
                onChange={(event) => setRedeemValue(event.target.value.toUpperCase())}
                placeholder="CMRD-YEAR-XXXX-XXXX-XXXX"
              />
              <button onClick={redeem} disabled={!redeemValue || busy === "redeem"}>
                {busy === "redeem" ? <LoaderCircle className="spin" size={15} /> : "Apply"}
              </button>
            </div>
          </div>
        </section>
      </div>

      <section className="surface payment-surface" id="payments">
        <div className="surface-heading">
          <div>
            <span className="eyebrow">Billing activity</span>
            <h2>Payment history</h2>
          </div>
          <span className="record-count">{payments.length} records</span>
        </div>
        <div className="data-table portal-payments">
          <div className="table-head">
            <span>Date</span><span>Plan</span><span>Amount</span><span>Status</span><span>Action</span>
          </div>
          {payments.length ? payments.map((payment) => (
            <div className="table-row" key={payment.id}>
              <span>{shortDate(payment.createdAt)}</span>
              <span>{payment.plan === "lifetime" ? "Lifetime" : "Annual"}</span>
              <span>${(payment.amountUsdCents / 100).toFixed(2)}</span>
              <span><i className={`status-chip ${payment.status === "finished" ? "success" : payment.status === "failed" || payment.status === "expired" ? "danger" : "pending"}`}>{payment.status.replaceAll("_", " ")}</i></span>
              <span>{payment.payAddress ? <button className="link-button payment-open" onClick={() => resumeCheckout(payment)}>Open payment</button> : "-"}</span>
            </div>
          )) : (
            <div className="table-empty">No hosted-service payments yet.</div>
          )}
        </div>
      </section>

      <section className="source-band">
        <span className="source-icon"><Code2 size={20} /></span>
        <span>
          <strong>Public and self-hostable</strong>
          <small>The source remains available under the MIT license.</small>
        </span>
        <a className="button secondary" href={sourceUrl} target="_blank" rel="noreferrer">
          View repository
        </a>
      </section>

      {checkoutState ? (
        <dialog ref={dialog} className="checkout-dialog" aria-labelledby="checkout-title" onCancel={(event) => { event.preventDefault(); closeCheckout(); }}>
          <header className="checkout-dialog-header">
            <div>
              <span className="eyebrow">Secure crypto checkout</span>
              <h2 id="checkout-title">{checkoutState.payment ? "Payment details" : "Choose a network"}</h2>
            </div>
            <button className="icon-button" onClick={closeCheckout} title="Close checkout"><X size={18} /></button>
          </header>
          <div className="checkout-dialog-body" key={checkoutState.payment?.id ?? "networks"}>
            {!checkoutState.payment ? (
              <>
                <p className="checkout-lead">Select the network you will use. Only USDT and USDC networks enabled for this merchant account appear here.</p>
                <div className="currency-grid">
                  {currencies.map((currency) => (
                    <button
                      className={`currency-option${selectedCurrency === currency.code ? " selected" : ""}`}
                      key={currency.code}
                      onClick={() => setSelectedCurrency(currency.code)}
                      aria-pressed={selectedCurrency === currency.code}
                    >
                      <span className="currency-icon"><Network size={18} /></span>
                      <span><strong>{currency.asset}</strong><small>{currency.network}</small></span>
                      <i aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <button className="button primary checkout-submit" onClick={createCheckout} disabled={!selectedCurrency || busy === "checkout-create"}>
                  {busy === "checkout-create" ? <LoaderCircle className="spin" size={16} /> : <QrCode size={16} />}
                  Show payment details
                </button>
              </>
            ) : (
              <PaymentInstructions
                key={`${checkoutState.payment.id}:${checkoutState.payment.expiresAt}`}
                payment={checkoutState.payment}
                copied={copied}
                action={paymentAction}
                onCopy={copyPaymentValue}
                onUpdate={updatePayment}
              />
            )}
            {checkoutError ? <p className="inline-alert error" role="alert">{checkoutError}</p> : null}
          </div>
        </dialog>
      ) : null}
    </div>
  );
}

function PaymentInstructions({
  payment,
  copied,
  action,
  onCopy,
  onUpdate,
}: {
  payment: Payment;
  copied: string;
  action: PaymentAction | null;
  onCopy: (value: string, label: string) => void;
  onUpdate: (action: PaymentAction) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [qr, setQr] = useState("");
  const qrText = payment.payAddress && (payment.payinExtraId ? `${payment.payAddress}?memo=${payment.payinExtraId}` : payment.payAddress);
  const expiry = Date.parse(payment.expiresAt ?? "");
  const seconds = Math.max(0, Math.ceil((expiry - now) / 1000)) || 0;
  const amount = payment.payAmount?.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1");
  const waiting = payment.status === "waiting";
  const quoteExpired = waiting && !seconds;
  const canSend = waiting && seconds > 0 && Boolean(payment.payAddress && payment.payAmount);
  const terminal = TERMINAL_PAYMENT_STATUSES.includes(payment.status);
  const statusLabel = payment.status === "finished" ? "Payment confirmed"
    : quoteExpired ? "Quote expired"
    : payment.status.replaceAll("_", " ");
  const canCheck = !terminal || ["expired", "partially_paid"].includes(payment.status);

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  useEffect(() => {
    if (!qrText) return;
    let current = true;
    QRCode.toDataURL(qrText, { width: 220, margin: 2, color: { dark: "#17202a", light: "#ffffff" } })
      .then((image) => { if (current) setQr(image); })
      .catch(() => { if (current) setQr(""); });
    return () => { current = false; };
  }, [qrText]);

  return (
    <>
      <div className="checkout-summary">
        <span><small>Plan</small><strong>{payment.plan === "lifetime" ? "Lifetime" : "Annual"}</strong></span>
        <span><small>Network</small><strong>{payment.network || payment.payCurrency}</strong></span>
        <i className={`status-chip ${payment.status === "finished" ? "success" : terminal || quoteExpired ? "danger" : "pending"}`}>{statusLabel}</i>
      </div>
      {canSend ? <div className="checkout-payment-grid">
        <div className="qr-panel">
          {qr ? <><Image src={qr} alt="Payment QR code" width={188} height={188} unoptimized /><small>Scan with your wallet</small></> : <small>Use the address in your wallet.</small>}
        </div>
        <div className="payment-fields">
          <PaymentField label={`Send exactly (${payment.payCurrency || "crypto"})`} value={amount || "Unavailable"} copied={copied === "amount"} onCopy={() => amount && onCopy(amount, "amount")} />
          <PaymentField label="Payment address" value={payment.payAddress || "Unavailable"} copied={copied === "address"} onCopy={() => payment.payAddress && onCopy(payment.payAddress, "address")} />
          {payment.payinExtraId ? <PaymentField label="Memo / destination tag" value={payment.payinExtraId} copied={copied === "memo"} onCopy={() => onCopy(payment.payinExtraId!, "memo")} /> : null}
          <p className="checkout-warning">
            Send only {payment.payCurrency} on the {payment.network} network. Sending another asset or network may permanently lose funds.
            {payment.regularRate ? " The exchange rate can change when the transfer is processed." : null}
          </p>
        </div>
      </div> : null}
      {quoteExpired ? (
        <div className="checkout-quote-expired">
          <p role="status">If you haven’t sent funds, refresh the quote to get the current amount for this address. If you already sent funds, check this payment’s status.</p>
          <button className="button primary" type="button" disabled={Boolean(action)} onClick={() => onUpdate("quote")}>
            <RefreshCw className={action === "quote" ? "spin" : undefined} size={16} /> Refresh quote
          </button>
        </div>
      ) : (
        <div className="checkout-status-line">
          <span className={`status-dot ${payment.status === "finished" ? "done" : terminal ? "bad" : "live"}`} />
          <span role="status">{payment.status === "finished" ? "Your license has been updated."
            : payment.canRetry ? "If you haven’t sent funds, start a new payment. If you already sent funds, check this payment’s status."
            : payment.status === "expired" ? "This payment expired. Check its status before sending any more funds."
            : waiting ? "Waiting for a transfer." : terminal ? `Payment ${statusLabel}.` : "Checking blockchain confirmations."}</span>
          {canSend && payment.expiresAt ? <time dateTime={payment.expiresAt}>
            {payment.regularRate ? "Payment window ends in" : "Quote expires in"} {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </time> : null}
        </div>
      )}
      <PaymentField label="Payment reference" value={payment.id} copied={copied === "reference"} onCopy={() => onCopy(payment.id, "reference")} />
      {canCheck ? <div className="checkout-actions">
        <button className="button secondary" type="button" disabled={Boolean(action)} onClick={() => onUpdate("status")}>
          <RefreshCw className={action === "status" ? "spin" : undefined} size={16} /> Check status
        </button>
        {payment.canRetry ? <button className="button primary" type="button" disabled={Boolean(action)} onClick={() => onUpdate("retry")}>
          {action === "retry" ? <LoaderCircle className="spin" size={16} /> : <QrCode size={16} />} Start new payment
        </button> : null}
      </div> : null}
    </>
  );
}

function PaymentField({ label, value, copied, onCopy }: { label: string; value: string; copied: boolean; onCopy: () => void }) {
  return (
    <div className="payment-field">
      <small>{label}</small>
      <div><code>{value}</code><button className="icon-button" onClick={onCopy} disabled={value === "Unavailable"} title={`Copy ${label.toLowerCase()}`}>{copied ? <Check size={15} /> : <Copy size={15} />}</button></div>
    </div>
  );
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" }).format(new Date(value));
}

function relativeTime(value: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

function deviceName(machineInfo: unknown) {
  if (!machineInfo || typeof machineInfo !== "object") return "Windows computer";
  const info = machineInfo as Record<string, unknown>;
  return String(info.hostname || info.computerName || info.platform || "Windows computer");
}
