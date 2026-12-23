// The café profile lists these events without a confirmed next date.
export const eventProfile = {
  source: "https://www.instagram.com/fourthplace__/",
  pastActivities: [
    "Halloween gatherings",
    "Art and stippling workshops",
    "Lantern and candle holder workshops",
  ],
};

// Add past events only when the original post confirms the date and details.
// Include the Satara time offset so visitors see the local time.
export const pastEvents = [
  {
    title: "Open Mic",
    startsAt: "2026-12-19T19:00:00+05:30",
    entry: "The poster lists free entry for performers and ₹99 for the audience.",
    source: "https://www.instagram.com/fourthplace__/p/DhDKeBIoVzY/",
    poster: "/assets/posts/open-mic-december.webp",
  },
];
