export const site = {
  // The public address. Loyalty cards store it, so keep it permanent.
  url: "https://www.fourthplace.cafe",
  instagram:
    import.meta.env.VITE_INSTAGRAM_URL ||
    "https://www.instagram.com/fourthplace__/",
  whatsapp: "https://wa.me/918006006989",
  maps: "https://maps.google.com/?q=Cafe+Fourth+Place+Satara",
  // Opens driving directions from the location of the visitor.
  drive: `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent("Cafe Fourth Place, Shaniwar Peth, Rajmachi, Guruwar Peth, Satara, Maharashtra 415002")}`,
  phone: "+91 80060 06989",
  address: "Shaniwar Peth, Satara, Maharashtra 415002",
  hours: "11:00 AM to 11:00 PM, every day",
};
export const menuSections = [
  ["hot-coffee", "Hot brews"],
  ["cold-coffee", "Cold coffees & frappés"],
  ["coolers", "Coolers & iced teas"],
  ["snacks", "Fries & bites"],
  ["burgers", "Burgers"],
  ["sandwiches", "Paninis & sandwiches"],
  ["pasta", "Pasta"],
  ["desserts", "Desserts"],
  ["art", "Art kits"],
  ["add-ons", "Add-ons"],
];
export const rupees = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
