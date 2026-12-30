import { ASLEEP_MESSAGE, isAsleep, serverFetch } from "./server.js";

let csrf = "";
let workspaceCurrency = "INR";
let workspaceTimezone = "Asia/Kolkata";
export function setLoyaltyContext(bootstrap) {
  workspaceCurrency = bootstrap.currency || "INR";
  workspaceTimezone = bootstrap.timezone || "Asia/Kolkata";
}
export function setLoyaltyCsrf(value) {
  csrf = value || "";
}
export async function loyaltyApi(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await serverFetch(`/loyalty-api/api${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(csrf ? { "X-CSRF-Token": csrf } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    const error = new Error(
      "The connection failed. Check your connection and try again.",
    );
    error.status = 0;
    throw error;
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(data.detail)
      ? data.detail.map((item) => item.msg).join(". ")
      : data.detail;
    const error = new Error(
      isAsleep(response)
        ? ASLEEP_MESSAGE
        : message || "The request failed. Please try again.",
    );
    error.status = response.status;
    if (
      response.status === 401 &&
      path !== "/auth/login" &&
      path !== "/auth/session"
    )
      window.dispatchEvent(new Event("loyalty-session-expired"));
    throw error;
  }
  return data;
}
export const money = (minor, currency = workspaceCurrency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: minor % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(minor / 100);
export function toMinor(value) {
  const text = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(result) && result > 0 && result <= 100000000
    ? result
    : null;
}
export const count = (value) => new Intl.NumberFormat("en-IN").format(value);
export const staffDate = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: workspaceTimezone,
  }).format(new Date(/Z$|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`));
