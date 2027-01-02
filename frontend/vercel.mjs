// Vercel serves the website and forwards API requests to the backend. The
// browser then uses one address, which the staff session cookie needs.
const backend = (
  process.env.BACKEND_URL || "https://fourthplace.onrender.com"
).replace(/\/$/, "");

const forward = (path) => ({
  source: `/${path}/:path*`,
  destination: `${backend}/${path}/:path*`,
});

// Search results show only the public address, not the vercel.app addresses.
const headers = [
  {
    source: "/(.*)",
    missing: [{ type: "host", value: "www.fourthplace.cafe" }],
    headers: [{ key: "X-Robots-Tag", value: "noindex" }],
  },
];

export const config = {
  headers,
  rewrites: [
    forward("api"),
    forward("loyalty-api"),
    forward("uploads"),
    { source: "/(.*)", destination: "/index.html" },
  ],
};
