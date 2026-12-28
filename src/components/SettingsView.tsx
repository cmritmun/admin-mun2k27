"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import {
  buildPreviewEmail,
  buildPreviewPortfolioEmail,
} from "@/lib/email-preview";
import { useAppContext } from "./AppProvider";

const PAYMENT_PLACEHOLDERS = [
  "{{name}}",
  "{{committee}}",
  "{{committeeFull}}",
  "{{email}}",
  "{{phone}}",
  "{{paymentLink}}",
  "{{bankName}}",
  "{{accountName}}",
  "{{accountNumber}}",
  "{{ifscCode}}",
  "{{eventName}}",
] as const;

const PORTFOLIO_PLACEHOLDERS = [
  "{{name}}",
  "{{committee}}",
  "{{committeeFull}}",
  "{{portfolio}}",
  "{{allocationCard}}",
  "{{email}}",
  "{{phone}}",
  "{{eventName}}",
] as const;

type TemplateTab = "payment" | "portfolio";

export function SettingsView() {
  const { emailConfig, setEmailConfig, showToast } = useAppContext();

  const [templateTab, setTemplateTab] = useState<TemplateTab>("payment");
  const [eventName, setEventName] = useState("");
  const [bannerUrl, setBannerUrl] = useState("/cmrit-mun-banner.jpg");
  const [defaultPaymentLink, setDefaultPaymentLink] = useState(
    "https://forms.gle/dBmouCByCr2F6nbo8"
  );
  const [bankName, setBankName] = useState("HDFC BANK");
  const [accountName, setAccountName] = useState(
    "CMR Institute of Technology - T&P"
  );
  const [accountNumber, setAccountNumber] = useState("50100877590994");
  const [ifscCode, setIfscCode] = useState("HDFC0001640");
  const [emailSubjectTemplate, setEmailSubjectTemplate] = useState("");
  const [emailBodyTemplate, setEmailBodyTemplate] = useState("");
  const [portfolioEmailSubjectTemplate, setPortfolioEmailSubjectTemplate] =
    useState("");
  const [portfolioEmailBodyTemplate, setPortfolioEmailBodyTemplate] =
    useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data.settings) return;
        setEventName(data.settings.eventName ?? "");
        setBannerUrl(data.settings.bannerUrl ?? "/cmrit-mun-banner.jpg");
        setDefaultPaymentLink(data.settings.defaultPaymentLink ?? "");
        setBankName(data.settings.bankName ?? "HDFC BANK");
        setAccountName(
          data.settings.accountName ?? "CMR Institute of Technology - T&P"
        );
        setAccountNumber(data.settings.accountNumber ?? "50100877590994");
        setIfscCode(data.settings.ifscCode ?? "HDFC0001640");
        setEmailSubjectTemplate(data.settings.emailSubjectTemplate ?? "");
        setEmailBodyTemplate(data.settings.emailBodyTemplate ?? "");
        setPortfolioEmailSubjectTemplate(
          data.settings.portfolioEmailSubjectTemplate ?? ""
        );
        setPortfolioEmailBodyTemplate(
          data.settings.portfolioEmailBodyTemplate ?? ""
        );
        if (data.emailConfig) setEmailConfig(data.emailConfig);
      })
      .catch(() => {
        if (active) setError("Failed to load settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setEmailConfig]);

  const preview = useMemo(() => {
    if (templateTab === "portfolio") {
      return buildPreviewPortfolioEmail(
        portfolioEmailSubjectTemplate,
        portfolioEmailBodyTemplate,
        {
          name: "Ananya Verma",
          email: "ananya@example.com",
          phone: "+91 98765 43210",
          committee: "DISEC",
          portfolio: "France",
          eventName: eventName || "CMRIT MUN Chapter II",
        },
        bannerUrl
      );
    }

    return buildPreviewEmail(
      emailSubjectTemplate,
      emailBodyTemplate,
      {
        name: "Ananya Verma",
        email: "ananya@example.com",
        phone: "+91 98765 43210",
        committee: "DISEC",
        paymentLink:
          defaultPaymentLink || "https://forms.gle/dBmouCByCr2F6nbo8",
        eventName: eventName || "CMRIT MUN Chapter II",
        bankName,
        accountName,
        accountNumber,
        ifscCode,
      },
      bannerUrl
    );
  }, [
    templateTab,
    emailSubjectTemplate,
    emailBodyTemplate,
    portfolioEmailSubjectTemplate,
    portfolioEmailBodyTemplate,
    defaultPaymentLink,
    eventName,
    bankName,
    accountName,
    accountNumber,
    ifscCode,
    bannerUrl,
  ]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName,
          bannerUrl,
          defaultPaymentLink,
          bankName,
          accountName,
          accountNumber,
          ifscCode,
          emailSubjectTemplate,
          emailBodyTemplate,
          portfolioEmailSubjectTemplate,
          portfolioEmailBodyTemplate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save settings.");
        return;
      }
      if (data.emailConfig) setEmailConfig(data.emailConfig);
      showToast({ tone: "success", message: "Settings saved." });
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  const isPreview = emailConfig?.mode === "preview";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure the CMRIT MUN Chapter II banner, email-only bank transfer
          details, confirmation form link, and both formal email templates.
        </p>
      </div>

      {/* Delivery Status Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Email Delivery Provider
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sender address:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                {emailConfig?.fromAddress ?? "Loading…"}
              </code>
            </p>
          </div>
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isPreview
                ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
            }`}
          >
            {isPreview ? (
              "Preview Mode (No SMTP Password)"
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> SMTP Connected
              </>
            )}
          </span>
        </div>

        {isPreview && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              To enable live email sending via Gmail / Google Workspace SMTP:
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>
                Open your Google Account for{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono ring-1 ring-slate-200">
                  mun@cmritonline.ac.in
                </code>{" "}
                → <strong>Security</strong> → enable{" "}
                <strong>2-Step Verification</strong>.
              </li>
              <li>
                Search for <strong>App passwords</strong>, create one named{" "}
                <em>MUN Admin</em>, and copy the 16-character password.
              </li>
              <li>
                Set these variables in{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono ring-1 ring-slate-200">
                  .env.local
                </code>{" "}
                (and Vercel Environment Variables when deploying):
              </li>
            </ol>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-[#062a25] px-3.5 py-2.5 font-mono text-[11px] text-emerald-50">
{`SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=mun@cmritonline.ac.in
SMTP_PASS=your_16_char_app_password
EMAIL_FROM="CMRIT MUN Secretariat <mun@cmritonline.ac.in>"`}
            </pre>
            <p className="mt-2 text-slate-500">
              When using a local banner path like{" "}
              <code className="font-mono">/cmrit-mun-banner.jpg</code>, the app
              automatically embeds it as an inline CID image attachment when
              sending through SMTP. Restart the server after editing{" "}
              <code className="font-mono">.env.local</code>.
            </p>
          </div>
        )}
      </div>

      {/* Template Editor + Live Preview */}
      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
      ) : (
        <form
          onSubmit={handleSave}
          className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]"
        >
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <h2 className="text-sm font-semibold text-slate-900">
              Conference, Bank Details &amp; Email Templates
            </h2>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="settings-event"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Event Name
              </label>
              <input
                id="settings-event"
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="settings-banner"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Event Banner Path / URL
              </label>
              <input
                id="settings-banner"
                type="text"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="/cmrit-mun-banner.jpg"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Uses <code className="font-mono">/cmrit-mun-banner.jpg</code>{" "}
                from <code className="font-mono">public/</code> (embedded inline
                over SMTP), or paste a public HTTPS image URL.
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-[#e3d9be] bg-[#fcf9f1] p-3.5">
              <p className="text-[11px] font-bold tracking-wider text-[#06332d] uppercase">
                Bank Transfer Details (Included in Payment Email Only)
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-bank-name"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Bank Name
                  </label>
                  <input
                    id="settings-bank-name"
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-ifsc"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    IFSC Code
                  </label>
                  <input
                    id="settings-ifsc"
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="settings-account-name"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Account Name
                </label>
                <input
                  id="settings-account-name"
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-account-no"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Account Number
                </label>
                <input
                  id="settings-account-no"
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-link"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Default Payment Confirmation Form Link
              </label>
              <input
                id="settings-link"
                type="url"
                value={defaultPaymentLink}
                onChange={(e) => setDefaultPaymentLink(e.target.value)}
                placeholder="https://forms.gle/dBmouCByCr2F6nbo8"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>

            {/* Template Switcher Tabs */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-4 flex gap-1.5 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setTemplateTab("payment")}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    templateTab === "payment"
                      ? "bg-[#062a25] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  1. Payment Instructions Mail
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateTab("portfolio")}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    templateTab === "portfolio"
                      ? "bg-[#062a25] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  2. Portfolio Allocation Mail
                </button>
              </div>

              {templateTab === "payment" ? (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="settings-subject"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Payment Email Subject
                    </label>
                    <input
                      id="settings-subject"
                      type="text"
                      required
                      value={emailSubjectTemplate}
                      onChange={(e) => setEmailSubjectTemplate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="settings-body"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Payment Email Body
                      </label>
                      <div className="flex flex-wrap gap-1">
                        {PAYMENT_PLACEHOLDERS.map((token) => (
                          <button
                            key={token}
                            type="button"
                            onClick={() =>
                              setEmailBodyTemplate(
                                (prev) =>
                                  `${prev}${prev.endsWith("\n") || prev === "" ? "" : " "}${token}`
                              )
                            }
                            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      id="settings-body"
                      required
                      rows={11}
                      value={emailBodyTemplate}
                      onChange={(e) => setEmailBodyTemplate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="settings-portfolio-subject"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Portfolio Allocation Email Subject
                    </label>
                    <input
                      id="settings-portfolio-subject"
                      type="text"
                      required
                      value={portfolioEmailSubjectTemplate}
                      onChange={(e) =>
                        setPortfolioEmailSubjectTemplate(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="settings-portfolio-body"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Portfolio Allocation Email Body
                      </label>
                      <div className="flex flex-wrap gap-1">
                        {PORTFOLIO_PLACEHOLDERS.map((token) => (
                          <button
                            key={token}
                            type="button"
                            onClick={() =>
                              setPortfolioEmailBodyTemplate(
                                (prev) =>
                                  `${prev}${prev.endsWith("\n") || prev === "" ? "" : " "}${token}`
                              )
                            }
                            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      id="settings-portfolio-body"
                      required
                      rows={11}
                      value={portfolioEmailBodyTemplate}
                      onChange={(e) =>
                        setPortfolioEmailBodyTemplate(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#062a25] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b3b34] disabled:opacity-50"
              >
                <Save className="h-4 w-4 text-[#f3d284]" />
                {saving ? "Saving…" : "Save Settings"}
              </button>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                {templateTab === "portfolio"
                  ? "Live Preview — Portfolio Allocation (DISEC · France)"
                  : "Live Preview — Payment Instructions (DISEC)"}
              </p>
              <p className="mt-1 truncate text-sm font-medium text-slate-900">
                {preview.subject}
              </p>
            </div>
            <iframe
              title="Live email template preview"
              sandbox=""
              srcDoc={preview.html}
              className="min-h-[960px] w-full flex-1 bg-[#eceae4]"
            />
          </div>
        </form>
      )}
    </div>
  );
}
