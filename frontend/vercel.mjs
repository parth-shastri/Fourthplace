// Vercel serves the website and forwards API requests to the backend. The
// browser then uses one address, which the staff session cookie needs.
const backend = (
  process.env.BACKEND_URL || "https://fourthplace.onrender.com"
).replace(/\/$/, "");

const forward = (path) => ({
  source: `/${path}/:path*`,
  destination: `${backend}/${path}/:path*`,
});

// Only a preview sets its own backend. Keep previews out of search results.
const headers = process.env.BACKEND_URL
  ? [
      {
        source: "/(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ]
  : [];

export const config = {
  headers,
  rewrites: [
    forward("api"),
    forward("loyalty-api"),
    forward("uploads"),
    { source: "/(.*)", destination: "/index.html" },
  ],
};
