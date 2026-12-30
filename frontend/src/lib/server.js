import { toast } from "sonner";

// A free server stops after 15 quiet minutes and needs about a minute to start.
const HEALTH = "/loyalty-api/health";
const MAY_SLEEP_AFTER = 10 * 60 * 1000;
const WAKE_LIMIT = 90 * 1000;
const PING_EVERY = 2500;
const NOTICE_AFTER = 1500;
const NOTICE = "server-waking";

export const ASLEEP_MESSAGE =
  "The server did not start. Wait a minute, then try again.";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The host answers for a stopped server. The app itself always sends JSON. */
export function isAsleep(response) {
  return (
    [502, 503, 504].includes(response.status) &&
    !response.headers.get("content-type")?.includes("application/json")
  );
}

let lastAnswer = 0;
let waking = null;

/** Only the team sees this. The café pages have their own loading states. */
function showNotice() {
  if (!/^\/(staff|admin)(\/|$)/.test(globalThis.location?.pathname)) return;
  toast.loading("Waking the server. This can take a minute.", {
    id: NOTICE,
    duration: Infinity,
  });
}

async function pingUntilAwake() {
  const deadline = Date.now() + WAKE_LIMIT;
  const notice = setTimeout(showNotice, NOTICE_AFTER);
  try {
    for (;;) {
      const response = await fetch(HEALTH, { cache: "no-store" });
      if (!isAsleep(response)) {
        lastAnswer = Date.now();
        return response;
      }
      if (Date.now() >= deadline) return response;
      await wait(PING_EVERY);
    }
  } finally {
    clearTimeout(notice);
    toast.dismiss(NOTICE);
  }
}

/** Start the server if it stopped. Calls at the same time share one wait. */
export function wakeServer() {
  waking ??= pingUntilAwake().finally(() => {
    waking = null;
  });
  return waking;
}

/**
 * `fetch` for our own server. It waits for a stopped server to start.
 * A read is sent again. A change is sent only once, so it cannot repeat.
 */
export async function serverFetch(url, options = {}) {
  const isRead = (options.method || "GET") === "GET";
  if (!isRead && Date.now() - lastAnswer > MAY_SLEEP_AFTER) {
    const health = await wakeServer();
    if (isAsleep(health)) return health;
  }
  let response = await fetch(url, options);
  if (isRead && isAsleep(response)) {
    const health = await wakeServer();
    if (isAsleep(health)) return health;
    response = await fetch(url, options);
  }
  if (!isAsleep(response)) lastAnswer = Date.now();
  return response;
}
