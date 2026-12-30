const SHOW_FOR = 2000;
const WAIT_FOR_PHOTOS = 3500;
const LEAVE_FOR = 750;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Wait for the photographs that the visitor sees first. */
function firstPhotos() {
  const pending = [...document.querySelectorAll("#root img")].filter(
    (image) => image.loading !== "lazy" && !image.complete,
  );
  return Promise.allSettled(pending.map((image) => image.decode()));
}

let closing = false;

/** Lift the opening screen from index.html after the first page is ready. */
export async function closeWelcome() {
  const root = document.documentElement;
  if (!root.dataset.welcome || closing) return;
  closing = true;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  await Promise.all([
    window.welcomeStarted.then(() => wait(still ? 0 : SHOW_FOR)),
    Promise.race([firstPhotos(), wait(WAIT_FOR_PHOTOS)]),
  ]);
  try {
    sessionStorage.setItem("fp_welcomed", "1");
  } catch {
    // The screen can show again. The page still works.
  }
  root.dataset.welcome = "leaving";
  await wait(still ? 0 : LEAVE_FOR);
  delete root.dataset.welcome;
  document.getElementById("welcome")?.remove();
}
