import { getAuth, sendSignInLinkToEmail } from "firebase/auth";
import { useState, useEffect, useRef } from "react";
import {
  isSignInWithEmailLink,
  signInWithEmailLink
} from "firebase/auth";
import { app } from "./firebase";
const auth = getAuth(app);



// ─── PRICING ──────────────────────────────────────────────────────────────────
function calcRoomPrice(ci, co, adults = 1, children = 0, seniors = 0) {
  if (!ci || !co) return 0;
  let total = 0;
  for (let d = new Date(ci); d < new Date(co); d.setDate(d.getDate() + 1)) {
    const wd = d.getDay();
    total += wd === 5 || wd === 6 ? 9600 : 8000;
    total += children * 500 + seniors * 300;
  }
  return Math.round(total);
}
const nts = (a, b) =>
  !a || !b ? 0 : Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000));

// ─── COLOURS ──────────────────────────────────────────────────────────────────
const G = {
  gold: "#C9A84C", goldL: "#E8C97A", goldD: "#8A6A2A",
  navy: "#0B1426", navyM: "#122040", navyL: "#1A2E55",
  cream: "#F7F0E3", creamD: "#EDE4D0",
  text: "#2A1F0E", textL: "#6B5A3E",
};

// ─── MOCK GUESTS (always available) ───────────────────────────────────────────
const MOCK_GUESTS = {
  ROYAL001: {
    password: "guest123", name: "Mr. Arjun Mehta",
    phone: "+91 98765 43210", email: "arjun@example.com",
    room: "Grand Deluxe Suite – Room 501",
    checkIn: "2025-04-10", checkOut: "2025-04-17",
    adults: 2, children: 1, seniors: 0,
    members: ["Mr. Arjun Mehta", "Mrs. Priya Mehta", "Aryan Mehta (Child)"],
    services: [
      { date: "2025-04-10", item: "Airport Pickup (BMW)", category: "Transport", qty: 1, rate: 3500, member: "Mr. Arjun Mehta" },
      { date: "2025-04-11", item: "Hyderabadi Dum Biryani", category: "Dining", qty: 3, rate: 450, member: "Room Service" },
      { date: "2025-04-11", item: "Butter Chicken", category: "Dining", qty: 2, rate: 380, member: "Mrs. Priya Mehta" },
      { date: "2025-04-12", item: "Full Body Swedish Massage", category: "Spa", qty: 2, rate: 2200, member: "Mr. Arjun Mehta" },
      { date: "2025-04-12", item: "Sauna Bath Session", category: "Spa", qty: 2, rate: 800, member: "Mrs. Priya Mehta" },
      { date: "2025-04-13", item: "Kingfisher Premium", category: "Bar", qty: 4, rate: 220, member: "Mr. Arjun Mehta" },
      { date: "2025-04-14", item: "Laundry & Dry Cleaning", category: "Convenience", qty: 1, rate: 1200, member: "Room Service" },
      { date: "2025-04-15", item: "Shirodhara Therapy", category: "Spa", qty: 1, rate: 3500, member: "Mrs. Priya Mehta" },
      { date: "2025-04-16", item: "Personalised Cake & Décor", category: "Premium", qty: 1, rate: 4500, member: "Room Service" },
    ],
  },
};

// ─── ROOM SERVICE MENU ────────────────────────────────────────────────────────
const ROOM_MENU = [
  { cat: "🍛 Biryani", items: [
    { name: "Hyderabadi Dum Biryani", price: 450 }, { name: "Mutton Dum Biryani", price: 550 },
    { name: "Prawn Biryani", price: 520 }, { name: "Paneer Biryani", price: 380 }, { name: "Egg Biryani", price: 320 },
  ]},
  { cat: "🍗 Indian", items: [
    { name: "Butter Chicken", price: 380 }, { name: "Chicken Tikka Masala", price: 400 },
    { name: "Paneer Butter Masala", price: 350 }, { name: "Dal Tadka", price: 280 }, { name: "Rogan Josh", price: 480 },
  ]},
  { cat: "🍝 Continental", items: [
    { name: "Grilled Chicken Steak", price: 650 }, { name: "Pasta Alfredo", price: 420 },
    { name: "Pasta Arrabbiata", price: 380 }, { name: "BBQ Pizza", price: 550 }, { name: "Club Sandwich", price: 320 },
  ]},
  { cat: "🦐 Seafood", items: [
    { name: "Butter Garlic Prawns", price: 680 }, { name: "Grilled Fish Steak", price: 620 },
    { name: "Crab Masala", price: 850 }, { name: "Fish Curry (Andhra)", price: 520 },
  ]},
  { cat: "🍨 Desserts", items: [
    { name: "Gulab Jamun", price: 180 }, { name: "Rasmalai", price: 200 },
    { name: "Brownie + Ice Cream", price: 280 }, { name: "Cheesecake", price: 320 },
  ]},
  { cat: "🥤 Drinks", items: [
    { name: "Fresh Mango Juice", price: 180 }, { name: "Masala Chai", price: 120 },
    { name: "Cappuccino", price: 200 }, { name: "Virgin Mojito", price: 250 }, { name: "Coconut Water", price: 150 },
  ]},
];

// ─── SERVICES TREE ────────────────────────────────────────────────────────────
const ST = [
  { icon: "🍽️", title: "Dining & Culinary", desc: "A universe of flavours from Nizami biryanis to continental steaks, crafted by master chefs.", subcategories: [
    { name: "🍛 Biryani Collection", items: [
      { name: "🍗 Chicken Biryani", subitems: ["Hyderabadi Dum Biryani", "Kacchi Biryani", "Masala Biryani", "Pepper Chicken Biryani"] },
      { name: "🐑 Mutton Biryani", subitems: ["Hyderabadi Mutton Dum Biryani", "Spicy Andhra Mutton Biryani", "Lucknowi Dum Biryani"] },
      { name: "🦐 Seafood Biryani", subitems: ["Prawn Biryani", "Fish Biryani", "Crab Biryani"] },
      { name: "🥚 Egg Biryani", subitems: ["Classic Egg Dum Biryani", "Spicy Andhra Egg Biryani"] },
      { name: "🥦 Veg Biryani", subitems: ["Paneer Biryani", "Mixed Vegetable Biryani", "Mushroom Biryani"] },
    ]},
    { name: "🦐 Seafood Specialties", items: [
      { name: "Prawn Dishes", subitems: ["Butter Garlic Prawns", "Tandoori Prawns", "Prawn Masala", "Chilli Prawns"] },
      { name: "Fish Dishes", subitems: ["Grilled Fish Steak", "Fish Curry – Andhra", "Fish Curry – Kerala", "Fish Fry"] },
      { name: "Other Seafood", subitems: ["Crab Masala", "Squid Fry", "Lobster Thermidor"] },
    ]},
    { name: "🍗 Indian Cuisine", items: [
      { name: "Chicken", subitems: ["Butter Chicken", "Chicken Tikka Masala", "Tandoori Chicken", "Chicken Chettinad"] },
      { name: "Paneer & Veg", subitems: ["Paneer Butter Masala", "Dal Tadka", "Palak Paneer", "Chana Masala"] },
      { name: "Breads", subitems: ["Garlic Naan", "Tandoori Roti", "Laccha Paratha"] },
    ]},
    { name: "🍝 Continental", items: [
      { name: "Grills & Steaks", subitems: ["Grilled Chicken Steak", "Grilled Fish", "BBQ Ribs", "Lamb Chops"] },
      { name: "Pasta", subitems: ["Pasta Alfredo", "Pasta Arrabbiata", "Penne Pesto", "Spaghetti Bolognese"] },
      { name: "Pizza & Burgers", subitems: ["Margherita", "Pepperoni", "BBQ Chicken", "Chicken Burger"] },
    ]},
    { name: "🥗 Buffet Dining", items: [
      { name: "Breakfast", subitems: ["Continental Spread", "South Indian Special", "Live Omelette Counter"] },
      { name: "Lunch", subitems: ["Veg Thali", "Non-Veg Thali", "International Spread", "Salad Bar"] },
      { name: "Dinner", subitems: ["Live Pasta Counter", "Live Grill Station", "Dessert Counter"] },
    ]},
    { name: "🍨 Desserts", items: [
      { name: "Indian Sweets", subitems: ["Gulab Jamun", "Rasmalai", "Kheer", "Jalebi"] },
      { name: "Continental", subitems: ["Brownie + Ice Cream", "Cheesecake", "Tiramisu", "Crème Brûlée"] },
    ]},
    { name: "🍽️ In-Room 24/7", items: [
      { name: "Full Menu", subitems: ["Any item delivered to room", "Express 30-min delivery"] },
      { name: "Midnight Snacks", subitems: ["Sandwiches & Wraps", "Soups", "Finger Foods"] },
      { name: "Custom Requests", subitems: ["Vegan / Keto / Jain meals", "Baby food on request"] },
    ]},
  ]},
  { icon: "🥤", title: "Beverages", desc: "Hand-pressed juices, artisan coffees, indulgent mocktails and wellness elixirs.", subcategories: [
    { name: "🧃 Fresh Juices", items: [
      { name: "Tropical", subitems: ["Mango 🥭", "Pineapple 🍍", "Coconut Water", "Watermelon 🍉"] },
      { name: "Citrus & Mixed", subitems: ["Orange 🍊", "Pomegranate", "Mixed Fruit", "Lemon Mint"] },
    ]},
    { name: "🥤 Soft Drinks", items: [
      { name: "Sodas", subitems: ["Coca-Cola", "Pepsi", "Sprite", "Fanta", "Diet Coke"] },
      { name: "Flavoured", subitems: ["Limca", "Thums Up", "Appy Fizz", "Mountain Dew"] },
    ]},
    { name: "🍹 Mocktails", items: [
      { name: "Classic", subitems: ["Virgin Mojito", "Blue Lagoon", "Strawberry Punch", "Fruit Punch"] },
      { name: "Signature", subitems: ["Green Apple Cooler", "Rose Lychee Sparkle", "Cucumber Mint Bliss"] },
    ]},
    { name: "☕ Hot Beverages", items: [
      { name: "Coffee", subitems: ["Espresso", "Cappuccino", "Latte", "Americano", "Filter Coffee"] },
      { name: "Tea", subitems: ["Masala Chai", "Green Tea", "Chamomile", "Hot Chocolate"] },
    ]},
    { name: "💧 Health Drinks", items: [
      { name: "Wellness", subitems: ["Coconut Water", "Lemon Honey Water", "Detox Green"] },
      { name: "Dairy", subitems: ["Buttermilk", "Lassi Sweet / Salted", "Flavoured Milk"] },
    ]},
  ]},
  { icon: "🍷", title: "Bar & Spirits", desc: "Premium international brands, expert sommelier and bespoke cocktails.", subcategories: [
    { name: "🍺 Beers", items: [
      { name: "Indian", subitems: ["Kingfisher Premium", "Kingfisher Ultra", "Bira 91", "Budweiser Magnum"] },
      { name: "International", subitems: ["Heineken", "Corona Extra", "Tuborg", "Stella Artois"] },
    ]},
    { name: "🍷 Wines", items: [
      { name: "Indian", subitems: ["Sula Sauvignon Blanc", "Sula Shiraz", "Grover Zampa Viognier"] },
      { name: "International", subitems: ["Jacob's Creek", "Robert Mondavi", "Moët & Chandon", "Veuve Clicquot"] },
    ]},
    { name: "🥃 Whiskey", items: [
      { name: "Scotch", subitems: ["Johnnie Walker Black", "Chivas Regal 12Y", "Glenfiddich 12Y", "Macallan 12Y"] },
      { name: "Indian & Irish", subitems: ["Blenders Pride", "Royal Stag", "Jameson Irish Whiskey"] },
      { name: "American", subitems: ["Jack Daniel's", "Maker's Mark", "Woodford Reserve"] },
    ]},
    { name: "🍸 Vodka & Gin", items: [
      { name: "Vodka", subitems: ["Grey Goose", "Absolut", "Belvedere", "Smirnoff"] },
      { name: "Gin", subitems: ["Bombay Sapphire", "Hendrick's", "Tanqueray", "Beefeater"] },
    ]},
    { name: "🍹 Cocktails", items: [
      { name: "Classic", subitems: ["Mojito", "Margarita", "Cosmopolitan", "Old Fashioned"] },
      { name: "Long Drinks", subitems: ["Long Island Iced Tea", "Singapore Sling", "Pina Colada"] },
      { name: "Signature Royal", subitems: ["Royal Saffron Martini", "Palace Sunset", "Midnight Royale"] },
    ]},
    { name: "🥂 Bar Services", items: [
      { name: "Exclusive", subitems: ["Sommelier Service", "Private Bar Setup in Room", "Custom Cocktail Mixing"] },
      { name: "Packages", subitems: ["Royal Bar Package", "Champagne Tower Setup", "Whiskey Tasting Session"] },
    ]},
  ]},
  { icon: "💆", title: "Spa & Wellness", desc: "Surrender to Ayurvedic wisdom and modern therapies in our opulent retreat.", subcategories: [
    { name: "🧘 Body Treatments", items: [
      { name: "Massages", subitems: ["Full Body Swedish", "Deep Tissue", "Hot Stone Therapy", "Aromatherapy", "Thai Massage"] },
      { name: "Scrubs & Wraps", subitems: ["Coffee Body Scrub", "Turmeric & Sandalwood Wrap", "Chocolate Indulgence"] },
    ]},
    { name: "🌿 Ayurveda", items: [
      { name: "Classic", subitems: ["Abhyanga Oil Massage", "Shirodhara Therapy", "Navarakizhi", "Elakizhi"] },
      { name: "Detox", subitems: ["Panchakarma (5-Day)", "Herbal Steam Therapy", "Virechana Cleanse"] },
    ]},
    { name: "♨️ Relaxation", items: [
      { name: "Heat", subitems: ["Sauna Bath", "Steam Bath", "Jacuzzi Therapy", "Hydrotherapy Pool"] },
      { name: "Float & Chill", subitems: ["Sensory Float Tank", "Ice Plunge Pool", "Himalayan Salt Room"] },
    ]},
    { name: "💅 Beauty & Grooming", items: [
      { name: "Face & Skin", subitems: ["Anti-Ageing Facial", "Gold Facial", "De-Tan", "LED Light Therapy"] },
      { name: "Hair", subitems: ["Hair Spa & Keratin", "Scalp Oil Massage", "Colour & Highlights"] },
      { name: "Nails", subitems: ["Manicure Classic / Gel", "Pedicure Classic / Spa", "Beard Grooming", "Bridal Package"] },
    ]},
    { name: "🧖 Wellness Programs", items: [
      { name: "Mind & Body", subitems: ["Stress Relief (3-Day)", "Yoga & Pranayama", "Guided Meditation", "Sound Healing"] },
      { name: "Fitness", subitems: ["Weight Loss Spa (7-Day)", "Full Body Detox", "Nutritionist Consultation"] },
    ]},
  ]},
  { icon: "🎉", title: "Events & Celebrations", desc: "Create timeless memories in our grand halls with world-class event planning.", subcategories: [
    { name: "💒 Weddings", items: [
      { name: "Packages", subitems: ["Royal Palace Wedding", "Intimate Garden Wedding", "Destination Planning"] },
      { name: "Reception", subitems: ["Banquet Hall (800 pax)", "Catering & Bar", "Floral Decoration", "Live Entertainment"] },
    ]},
    { name: "🎂 Social Events", items: [
      { name: "Birthdays", subitems: ["Kids Birthday Package", "Adult Milestone", "Surprise Party", "Custom Themed Décor"] },
      { name: "Anniversaries", subitems: ["Candlelight Dinner Package", "Couple's Spa & Dining", "Rooftop Setup"] },
    ]},
    { name: "🏢 Corporate", items: [
      { name: "Meetings", subitems: ["Boardroom (20 pax)", "Conference Hall (200 pax)", "AV & Tech Setup"] },
      { name: "Team Events", subitems: ["Corporate Team Dinner", "Annual Day", "Product Launch", "Award Ceremonies"] },
    ]},
    { name: "🎊 Event Services", items: [
      { name: "Planning & Décor", subitems: ["Full Event Coordination", "Floral & Theme Decoration", "Stage & Lighting"] },
      { name: "Catering", subitems: ["Live Cooking Stations", "Multi-Cuisine Catering", "Custom Menu Planning"] },
    ]},
  ]},
  { icon: "🚗", title: "Guest Convenience", desc: "Seamless services ensuring every moment of your stay is effortless.", subcategories: [
    { name: "✈️ Transport", items: [
      { name: "Airport", subitems: ["Standard Pickup", "Airport Drop", "Luxury Pickup (BMW / Mercedes)"] },
      { name: "City", subitems: ["Taxi / Cab Booking", "Chauffeur-Driven Tours", "Outstation Cab"] },
    ]},
    { name: "🗺️ Tours", items: [
      { name: "Local", subitems: ["Hyderabad Heritage Tour", "Charminar & Old City", "Ramoji Film City", "Golconda Fort"] },
      { name: "Outstation", subitems: ["Srisailam Day Trip", "Tirupati Package", "Custom Multi-Day Tour"] },
    ]},
    { name: "🛎️ In-Hotel", items: [
      { name: "Housekeeping", subitems: ["Daily Room Cleaning", "Extra Pillow / Blanket", "Turndown Service"] },
      { name: "Laundry", subitems: ["Standard (24hr)", "Express (3hr)", "Dry Cleaning", "Ironing"] },
      { name: "Concierge", subitems: ["Restaurant Reservations", "Medical Assistance", "Wake-up Call", "Courier Service"] },
    ]},
  ]},
  { icon: "👑", title: "Royal & Premium", desc: "Unparalleled luxury — every detail bespoke, every moment unforgettable.", subcategories: [
    { name: "👑 Royal Stay", items: [
      { name: "Suite Experience", subitems: ["Royal Suite Access", "Personalised Room Setup", "Luxury Bedding", "Aromatic Fragrance", "Fresh Flowers Daily"] },
      { name: "Privileges", subitems: ["Welcome Luxury Hamper", "Personal Butler", "Priority Check-in / out", "Dedicated Concierge"] },
    ]},
    { name: "🍽️ Private Dining", items: [
      { name: "Indoor", subitems: ["Private Candlelight Dinner", "In-Room Private Chef", "Wine Pairing Dinner", "Chef's Table"] },
      { name: "Outdoor", subitems: ["Rooftop Royal Dining", "Garden Private Dining", "Poolside Dinner"] },
    ]},
    { name: "🛎️ VIP Services", items: [
      { name: "Butler", subitems: ["Dedicated Butler 24/7", "Personal Shopping Assistant", "Wardrobe Valet"] },
      { name: "Fast-Track", subitems: ["Priority Check-in", "Express Check-out", "Express Laundry (1hr)"] },
    ]},
    { name: "🎁 Luxury Personalisation", items: [
      { name: "Celebrations", subitems: ["Custom Anniversary / Birthday Décor", "Personalised Cake", "Luxury Surprise"] },
      { name: "Wellness Luxury", subitems: ["In-room Jacuzzi Setup", "Couples Spa Package", "Private Yoga Session"] },
    ]},
    { name: "🚘 Premium Transport", items: [
      { name: "Fleet", subitems: ["BMW 7 Series", "Mercedes S-Class", "Range Rover HSE", "Rolls-Royce (Special Request)"] },
      { name: "Tours", subitems: ["City Royal Tour (Half Day)", "City Royal Tour (Full Day)", "Heritage Hyderabad in Luxury"] },
    ]},
  ]},
];

// ─── CSS INJECTION ────────────────────────────────────────────────────────────
const injectStyles = () => {
  if (document.getElementById("rp-styles")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=Cinzel:wght@400;600;700&family=Lato:wght@300;400;700&display=swap";
  document.head.appendChild(link);
  const s = document.createElement("style");
  s.id = "rp-styles";
  s.textContent = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body { background: ${G.navy}; font-family: 'Lato', sans-serif; color: ${G.cream}; overflow-x: hidden; }
    ::-webkit-scrollbar { width: 5px; }
    ::-webkit-scrollbar-track { background: ${G.navy}; }
    ::-webkit-scrollbar-thumb { background: ${G.goldD}; border-radius: 3px; }

    /* ── Scroll reveal ── */
    .sr, .sr-l, .sr-r, .sr-z {
      will-change: opacity, transform;
    }
    .sr   { opacity: 0; transform: translateY(44px);   transition: opacity .85s cubic-bezier(.22,1,.36,1), transform .85s cubic-bezier(.22,1,.36,1); }
    .sr-l { opacity: 0; transform: translateX(-52px);  transition: opacity .85s cubic-bezier(.22,1,.36,1), transform .85s cubic-bezier(.22,1,.36,1); }
    .sr-r { opacity: 0; transform: translateX(52px);   transition: opacity .85s cubic-bezier(.22,1,.36,1), transform .85s cubic-bezier(.22,1,.36,1); }
    .sr-z { opacity: 0; transform: scale(.88);         transition: opacity .9s  cubic-bezier(.22,1,.36,1), transform .9s  cubic-bezier(.22,1,.36,1); }
    .sr.vis, .sr-l.vis, .sr-r.vis { opacity: 1 !important; transform: none !important; }
    .sr-z.vis { opacity: 1 !important; transform: scale(1) !important; }

    /* ── Stagger delays ── */
    .d1{transition-delay:.07s!important} .d2{transition-delay:.14s!important} .d3{transition-delay:.21s!important}
    .d4{transition-delay:.28s!important} .d5{transition-delay:.35s!important} .d6{transition-delay:.42s!important}
    .d7{transition-delay:.49s!important} .d8{transition-delay:.56s!important}

    /* ── Page entry ── */
    .pg { animation: pgIn .65s cubic-bezier(.22,1,.36,1) both; }
    @keyframes pgIn { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:none; } }

    /* ── Hero ── */
    @keyframes hTitle { from { opacity:0; transform:translateY(36px) scale(.94); } to { opacity:1; transform:none; } }
    @keyframes hSub   { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
    @keyframes spin   { from { transform:rotate(0); } to { transform:rotate(360deg); } }
    @keyframes floatY { 0%,100%{transform:translateY(0);} 50%{transform:translateY(-12px);} }
    @keyframes glow   { 0%,100%{opacity:.7;} 50%{opacity:1;} }

    /* ── Services panel transitions ── */
    .pEnter { animation: pIn .6s cubic-bezier(.22,1,.36,1) both; }
    @keyframes pIn    { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:none; } }
    .itemIn { animation: iIn .5s cubic-bezier(.22,1,.36,1) both; }
    @keyframes iIn    { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:none; } }
    .subIn  { animation: sIn .4s cubic-bezier(.22,1,.36,1) both; }
    @keyframes sIn    { from { opacity:0; transform:translateX(-10px); } to { opacity:1; transform:none; } }

    /* ── Micro-interactions ── */
    .gbtn { transition: transform .25s ease, box-shadow .25s ease !important; cursor: pointer; }
    .gbtn:hover { transform: translateY(-3px) !important; box-shadow: 0 16px 40px ${G.gold}55 !important; }
    .gbtn:active { transform: translateY(-1px) !important; }
    .clift { transition: transform .28s ease, box-shadow .28s ease, border-color .28s ease !important; }
    .clift:hover { transform: translateY(-4px) !important; box-shadow: 0 22px 55px rgba(0,0,0,.55) !important; border-color: ${G.gold}99 !important; }
    .mitem { transition: background .25s ease, color .25s ease, transform .25s ease, border-color .25s ease, box-shadow .25s ease !important; }
    .earrow { display: inline-block; transition: transform .35s cubic-bezier(.22,1,.36,1) !important; }

    /* ── Gold divider ── */
    .gdiv { opacity:0; transform:scaleX(.2); transition:opacity .7s ease, transform .9s cubic-bezier(.22,1,.36,1); transform-origin:center; }
    .gdiv.vis { opacity:1 !important; transform:scaleX(1) !important; }

    /* ── Inputs ── */
    input:focus { border-color:${G.gold} !important; box-shadow:0 0 0 2px ${G.gold}33 !important; outline:none !important; }
    input { transition: border-color .2s, box-shadow .2s; }
  `;
  document.head.appendChild(s);
};

// ─── SCROLL REVEAL HOOK ────────────────────────────────────────────────────────
function useScrollReveal() {
  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vis"); obs.unobserve(e.target); } }),
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" }
    );
    document.querySelectorAll(".sr,.sr-l,.sr-r,.sr-z,.gdiv").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  });
}

// ─── ATOMS ────────────────────────────────────────────────────────────────────
const Div = () => (
  <div className="gdiv" style={{ display:"flex", alignItems:"center", gap:12, margin:"13px auto", maxWidth:300 }}>
    <div style={{ flex:1, height:1, background:`linear-gradient(to right,transparent,${G.gold})` }}/>
    <span style={{ color:G.gold, fontSize:15, animation:"glow 2.5s ease infinite" }}>✦</span>
    <div style={{ flex:1, height:1, background:`linear-gradient(to left,transparent,${G.gold})` }}/>
  </div>
);

const SecTitle = ({ sub, title, light }) => (
  <div style={{ textAlign:"center", marginBottom:52 }}>
    <p className="sr" style={{ fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:5, color:G.gold, textTransform:"uppercase", marginBottom:10 }}>{sub}</p>
    <h2 className="sr d1" style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(26px,4.5vw,46px)", fontWeight:700, color:light?G.cream:G.navy, lineHeight:1.2 }}>{title}</h2>
    <Div/>
  </div>
);

const lbl = { fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, textTransform:"uppercase", display:"block", marginBottom:8 };
const inp = (extra={}) => ({ width:"100%", background:G.navyL, border:`1px solid ${G.gold}44`, color:G.cream, padding:"13px 16px", fontFamily:"'Lato',sans-serif", fontSize:14, borderRadius:2, outline:"none", ...extra });
const btnP = { background:`linear-gradient(135deg,${G.gold},${G.goldD})`, color:G.navy, border:"none", padding:"14px 40px", fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:3, textTransform:"uppercase", borderRadius:2, boxShadow:`0 8px 24px ${G.gold}44` };

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
function Navbar({ active, go }) {
  const [sc, setSc] = useState(false);
  useEffect(() => { const f = () => setSc(window.scrollY > 50); window.addEventListener("scroll", f); return () => window.removeEventListener("scroll", f); }, []);
  return (
    <nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:1000, height:72, padding:"0 5%", display:"flex", alignItems:"center", justifyContent:"space-between", background:sc?"rgba(11,20,38,.96)":"transparent", backdropFilter:sc?"blur(16px)":"none", borderBottom:sc?`1px solid ${G.goldD}44`:"none", transition:"all .4s ease" }}>
      <div onClick={() => go("home")} style={{ fontFamily:"'Cinzel',serif", fontSize:20, letterSpacing:3, color:G.goldL, cursor:"pointer" }}>✦ ROYAL PALACE</div>
      <div style={{ display:"flex", gap:26 }}>
        {[["home","Home"],["rooms","Rooms"],["services","Services"],["book","Book Now"],["vault","Royal Vault"]].map(([id,l]) => (
          <button key={id} onClick={() => go(id)} style={{ background:"none", border:"none", borderBottom:active===id?`1px solid ${G.gold}`:"1px solid transparent", color:active===id?G.gold:G.cream, fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:2, textTransform:"uppercase", paddingBottom:3, cursor:"pointer", transition:"color .25s,border-color .25s" }}>{l}</button>
        ))}
      </div>
    </nav>
  );
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
function Hero({ go }) {
  const [sy, setSy] = useState(0);
  useEffect(() => { const f = () => setSy(window.scrollY); window.addEventListener("scroll", f, { passive:true }); return () => window.removeEventListener("scroll", f); }, []);
  return (
    <section style={{ minHeight:"100vh", position:"relative", display:"flex", alignItems:"center", justifyContent:"center", background:`radial-gradient(ellipse at 55% 40%,${G.navyL} 0%,${G.navy} 55%,#040B18 100%)`, overflow:"hidden" }}>
      <div style={{ position:"absolute", inset:0, backgroundImage:`url("https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1600&q=80")`, backgroundSize:"cover", backgroundPosition:"center", opacity:.1, transform:`translateY(${sy*.35}px)`, willChange:"transform" }}/>
      {[380,560,760].map((sz,i) => (
        <div key={i} style={{ position:"absolute", top:"50%", left:"50%", width:sz, height:sz, marginTop:-sz/2, marginLeft:-sz/2, border:`1px solid ${G.gold}${["28","18","0E"][i]}`, borderRadius:"50%", animation:`spin ${28+i*12}s linear infinite` }}/>
      ))}
      <div style={{ textAlign:"center", position:"relative", zIndex:1, padding:"0 5%" }}>
        <p style={{ fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:6, color:G.gold, textTransform:"uppercase", marginBottom:20, animation:"hSub .9s .2s ease both", opacity:0 }}>✦ HYDERABAD'S FINEST LUXURY RETREAT ✦</p>
        <h1 style={{ fontFamily:"'Playfair Display',serif", fontStyle:"italic", fontSize:"clamp(44px,9vw,108px)", fontWeight:900, lineHeight:1.02, background:`linear-gradient(140deg,${G.goldL},${G.gold},${G.goldD},${G.gold})`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", animation:"hTitle 1.1s .1s cubic-bezier(.22,1,.36,1) both", opacity:0 }}>Royal Palace</h1>
        <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(16px,2.2vw,24px)", color:G.creamD, fontStyle:"italic", marginBottom:6, animation:"hSub .9s .5s ease both", opacity:0 }}>Where Royalty Meets Timeless Elegance</p>
        <div style={{ animation:"hSub .9s .65s ease both", opacity:0 }}><Div/></div>
        <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}88`, letterSpacing:3, marginBottom:44, animation:"hSub .9s .8s ease both", opacity:0 }}>EXPERIENCE THE GRANDEUR OF ROYAL HOSPITALITY</p>
        <div style={{ display:"flex", gap:16, justifyContent:"center", flexWrap:"wrap", animation:"hSub .9s .95s ease both", opacity:0 }}>
          <button onClick={() => go("book")} className="gbtn" style={{ ...btnP }}>Reserve Your Chamber</button>
          <button onClick={() => go("services")} className="gbtn" style={{ background:"transparent", color:G.gold, border:`1px solid ${G.gold}`, padding:"15px 44px", fontFamily:"'Cinzel',serif", fontSize:12, letterSpacing:3, textTransform:"uppercase", borderRadius:2 }}>Explore Services</button>
        </div>
      </div>
      <div style={{ position:"absolute", bottom:36, left:"50%", transform:"translateX(-50%)", animation:"floatY 2.5s ease infinite" }}>
        <div style={{ width:1, height:56, background:`linear-gradient(to bottom,transparent,${G.gold})` }}/>
      </div>
    </section>
  );
}

// ─── ROOMS ────────────────────────────────────────────────────────────────────
function RoomsSection({ go }) {
  useScrollReveal();
  const feats = ["Panoramic city views · private balcony","King-sized luxury bed · Egyptian cotton","Marble ensuite · rain shower & Jacuzzi","24/7 in-room dining & dedicated butler","Smart home — lighting, temp, curtains","Complimentary minibar & welcome hamper","65″ 4K Smart TV · high-speed Wi-Fi","Walk-in wardrobe & in-room safe"];
  return (
    <section style={{ background:G.cream, padding:"110px 5%" }}>
      <SecTitle sub="Our Accommodation" title="The Grand Deluxe Suite"/>
      <div style={{ maxWidth:1100, margin:"0 auto", display:"grid", gridTemplateColumns:"1fr 1fr", gap:64, alignItems:"center" }}>
        <div className="sr-l">
          <div style={{ background:`url("https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80") center/cover`, height:500, borderRadius:3, boxShadow:`18px 18px 0 ${G.gold}44`, position:"relative" }}>
            <div style={{ position:"absolute", bottom:24, right:-24, background:G.navy, color:G.gold, padding:"18px 28px", fontFamily:"'Cinzel',serif", fontSize:12, letterSpacing:2, borderLeft:`3px solid ${G.gold}` }}>FROM ₹8,000 / NIGHT</div>
          </div>
        </div>
        <div className="sr-r">
          <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:18, color:G.textL, fontStyle:"italic", marginBottom:28, lineHeight:1.75 }}>A sanctuary of refined luxury blending royal heritage with contemporary comfort — your private palace awaits.</p>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:36 }}>
            {feats.map((f,i) => (
              <div key={i} className={`sr d${Math.min(i+1,8)}`} style={{ display:"flex", gap:8, alignItems:"flex-start" }}>
                <span style={{ color:G.gold, fontSize:12, marginTop:4 }}>✦</span>
                <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.text, lineHeight:1.55 }}>{f}</span>
              </div>
            ))}
          </div>
          <button onClick={() => go("book")} className="gbtn" style={{ background:G.navy, color:G.gold, border:`1px solid ${G.gold}`, padding:"14px 40px", fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:3, textTransform:"uppercase", borderRadius:2 }}>Book This Suite</button>
        </div>
      </div>
    </section>
  );
}

// ─── SERVICES ─────────────────────────────────────────────────────────────────
function ServicesSection() {
  useScrollReveal();
  const [aMain, setAMain] = useState(0);
  const [aSub, setASub] = useState(0);
  const [aItem, setAItem] = useState(null);
  const [sk, setSk] = useState(0);

  function chMain(i) { if (i === aMain) return; setSk(x=>x+1); setAMain(i); setASub(0); setAItem(null); }
  function chSub(i)  { if (i === aSub) return;  setSk(x=>x+1); setASub(i);  setAItem(null); }

  const main = ST[aMain];
  const sub  = main.subcategories[aSub];

  return (
    <section style={{ background:G.navy, padding:"110px 5%" }}>
      <SecTitle sub="At Your Service" title="World-Class Amenities" light/>
      <div style={{ maxWidth:1280, margin:"0 auto" }}>
        {/* Level-1 */}
        <div className="sr" style={{ display:"flex", gap:0, marginBottom:28, overflowX:"auto", borderBottom:`1px solid ${G.gold}33` }}>
          {ST.map((s,i) => (
            <button key={i} onClick={() => chMain(i)} style={{ background:"none", border:"none", borderBottom:aMain===i?`2px solid ${G.gold}`:"2px solid transparent", color:aMain===i?G.gold:`${G.cream}88`, padding:"13px 16px", fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:6, marginBottom:-1, transition:"color .25s,border-color .25s" }}>
              <span style={{ fontSize:15 }}>{s.icon}</span>{s.title}
            </button>
          ))}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"220px 1fr", gap:20 }}>
          {/* Level-2 sidebar */}
          <div key={`sb-${aMain}`} style={{ display:"flex", flexDirection:"column", gap:4 }}>
            {main.subcategories.map((sc,i) => (
              <button key={i} onClick={() => chSub(i)} className="mitem" style={{ background:aSub===i?`linear-gradient(135deg,${G.gold}28,${G.gold}10)`:"transparent", border:`1px solid ${aSub===i?G.gold+"88":G.gold+"22"}`, color:aSub===i?G.goldL:G.creamD, padding:"12px 14px", textAlign:"left", borderRadius:2, fontFamily:"'Lato',sans-serif", fontSize:12, cursor:"pointer", display:"flex", alignItems:"center", gap:8, transform:aSub===i?"translateX(4px)":"translateX(0)", boxShadow:aSub===i?`0 0 18px ${G.gold}22`:"none" }}>
                <span style={{ color:G.gold, fontSize:8, opacity:aSub===i?1:.25 }}>◆</span>{sc.name}
              </button>
            ))}
          </div>
          {/* Level-3 panel */}
          <div key={`pn-${aMain}-${aSub}-${sk}`} className="pEnter" style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}33`, borderRadius:4, padding:32 }}>
            <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:26, color:G.goldL, marginBottom:8 }}>{main.icon} {sub.name}</h3>
            <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:14, color:`${G.cream}88`, fontStyle:"italic", marginBottom:22, lineHeight:1.7 }}>{main.desc}</p>
            <Div/>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:10, marginTop:20 }}>
              {sub.items.map((item,i) => (
                <div key={i} className="itemIn" style={{ animationDelay:`${i*.09}s` }}>
                  <button onClick={() => setAItem(aItem===`${aSub}-${i}`?null:`${aSub}-${i}`)} style={{ width:"100%", background:aItem===`${aSub}-${i}`?`${G.gold}28`:`${G.navy}99`, border:`1px solid ${aItem===`${aSub}-${i}`?G.gold+"99":G.gold+"28"}`, color:aItem===`${aSub}-${i}`?G.goldL:G.cream, padding:"12px 14px", textAlign:"left", cursor:"pointer", borderRadius:2, fontFamily:"'Lato',sans-serif", fontSize:13, display:"flex", justifyContent:"space-between", alignItems:"center", transition:"background .25s,border-color .25s,color .25s,box-shadow .25s", boxShadow:aItem===`${aSub}-${i}`?`0 0 16px ${G.gold}33`:"none" }}>
                    <span>{item.name}</span>
                    <span className="earrow" style={{ color:G.gold, fontSize:11, transform:aItem===`${aSub}-${i}`?"rotate(90deg)":"rotate(0)" }}>▶</span>
                  </button>
                  {aItem===`${aSub}-${i}` && (
                    <div style={{ background:G.navy, border:`1px solid ${G.gold}22`, borderTop:"none", borderRadius:"0 0 2px 2px", padding:"10px 14px" }}>
                      {item.subitems.map((si,j) => (
                        <div key={j} className="subIn" style={{ animationDelay:`${j*.07}s`, display:"flex", gap:8, alignItems:"center", padding:"5px 0", borderBottom:j<item.subitems.length-1?`1px solid ${G.gold}14`:"none" }}>
                          <span style={{ color:G.gold, fontSize:9 }}>◈</span>
                          <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}cc` }}>{si}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── BOOKING ──────────────────────────────────────────────────────────────────
function BookingSection({
  onBooked,
  handleEmailVerify,
  checkEmailVerified,
  emailVerified,
  phoneVerified
}) {
  async function handleEmailVerify() {
  try {
    if (!email || email.trim() === "") {
      alert("Please enter email first");
      return;
    }

    const actionCodeSettings = {
      url: window.location.href,
      handleCodeInApp: true
    };

    await sendSignInLinkToEmail(auth, email, actionCodeSettings);

    localStorage.setItem("emailForSignIn", email);

    alert("Verification link sent!");
  } catch (err) {
    alert(err.message);
  }
}
  useScrollReveal();
  const [step, setStep] = useState(1);
  const [flex, setFlex] = useState("dates");
  const [ci, setCi] = useState(""); const [co, setCo] = useState("");
  const [fd, setFd] = useState("1 Week");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [email, setEmail] = useState("");
  const [adults, setAdults] = useState(1); const [children, setChildren] = useState(0); const [seniors, setSeniors] = useState(0);
  const [mnames, setMnames] = useState([]);
  const [pay, setPay] = useState("");
  const [done, setDone] = useState(false);

  // Fixed IDs generated once and never change
  const bidRef = useRef("ROYAL" + Math.floor(1000 + Math.random() * 9000));
  const bpwRef = useRef("rp"    + Math.floor(100  + Math.random() * 900));
  const bid = bidRef.current;
  const bpw = bpwRef.current;

  const FD = { "3 Days":3, "1 Week":7, "2 Weeks":14, "1 Month":30 };
  const td = new Date().toISOString().split("T")[0];
  const eci = ci || td;
  let eco = co;
  if (flex === "flexible" && eci) { const d = new Date(eci); d.setDate(d.getDate() + FD[fd]); eco = d.toISOString().split("T")[0]; }
  const nights = nts(eci, eco);
  const price  = calcRoomPrice(eci, eco, adults, children, seniors);
  const tg = adults + children + seniors;
  const ok1 = name.trim().length > 1 && phone.trim().length > 5 && email.includes("@") && tg > 0 && (flex === "flexible" ? true : (ci && co && nights > 0));

  useEffect(() => {
    setMnames(p => { const a = [...p]; while (a.length < tg) a.push(""); return a.slice(0, tg); });
  }, [adults, children, seniors]);

  function book() {
    const members = mnames.filter(m => m.trim()).length > 0 ? mnames.filter(m => m.trim()) : [name];
    const b = { id: bid, password: bpw, name, phone, email, room: "Grand Deluxe Suite", checkIn: eci, checkOut: eco, adults, children, seniors, price, payMode: pay, members, services: [] };
    onBooked(b); // ← saves into App's useRef registry
    setDone(true);
  }

  if (done) return (
    <section style={{ background:G.navy, padding:"100px 5%", minHeight:"80vh", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div className="pg" style={{ maxWidth:580, width:"100%", background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}66`, borderRadius:4, padding:"60px 52px", textAlign:"center" }}>
        <div style={{ fontSize:52, marginBottom:16, animation:"floatY 3s ease infinite" }}>✦</div>
        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:34, color:G.goldL, marginBottom:8 }}>Reservation Confirmed!</h2>
        <Div/>
        <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:17, color:G.creamD, fontStyle:"italic", marginBottom:32, lineHeight:1.7 }}>Welcome to Royal Palace, {name}. Your royal chamber is reserved.</p>

        {/* Credentials box */}
        <div style={{ background:G.navy, border:`2px solid ${G.gold}`, borderRadius:4, padding:28, marginBottom:28, textAlign:"left" }}>
          <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:16, textTransform:"uppercase" }}>🔐 Royal Vault Login Credentials</p>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <div>
              <div style={lbl}>Your Guest ID</div>
              <p style={{ fontFamily:"'Cinzel',serif", fontSize:22, color:G.gold, letterSpacing:4, animation:"glow 2s ease infinite", background:`${G.gold}18`, padding:"10px 14px", borderRadius:2, border:`1px solid ${G.gold}44` }}>{bid}</p>
            </div>
            <div>
              <div style={lbl}>Access Password</div>
              <p style={{ fontFamily:"'Cinzel',serif", fontSize:22, color:G.gold, letterSpacing:4, animation:"glow 2s ease infinite", background:`${G.gold}18`, padding:"10px 14px", borderRadius:2, border:`1px solid ${G.gold}44` }}>{bpw}</p>
            </div>
          </div>
          <p style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77`, marginTop:14, lineHeight:1.7 }}>Use these in <strong style={{color:G.gold}}>Royal Vault</strong> (top navbar) to track services, order food, and view your full bill.</p>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, textAlign:"left" }}>
          {[["Name",name],["Phone",phone],["Email",email],["Check-In",eci],["Check-Out",eco],["Nights",nights],["Room Total",`₹${price.toLocaleString("en-IN")}`],["Payment",pay.toUpperCase()]].map(([k,v]) => (
            <div key={k} style={{ borderLeft:`2px solid ${G.gold}`, paddingLeft:12 }}>
              <div style={{...lbl, marginBottom:3}}>{k}</div>
              <div style={{ color:G.cream, fontSize:13, fontFamily:"'Lato',sans-serif" }}>{v}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  return (
    <section style={{ background:G.navy, padding:"100px 5%", minHeight:"85vh" }}>
      <SecTitle sub="Reserve Your Stay" title="Book Your Royal Chamber" light/>
      <div style={{ maxWidth:880, margin:"0 auto" }}>
        {/* Steps */}
        <div className="sr" style={{ display:"flex", alignItems:"center", justifyContent:"center", marginBottom:48 }}>
          {["Guest Details","Review & Pay"].map((label,i) => (
            <div key={i} style={{ display:"flex", alignItems:"center" }}>
              <div style={{ width:38, height:38, borderRadius:"50%", background:step>i+1?G.gold:step===i+1?`linear-gradient(135deg,${G.gold},${G.goldD})`:"transparent", border:`1px solid ${G.gold}`, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Cinzel',serif", fontSize:13, color:step>=i+1?G.navy:G.gold, transition:"all .3s ease" }}>{step>i+1?"✓":i+1}</div>
              <span style={{ marginLeft:8, fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, color:step===i+1?G.gold:`${G.cream}55`, marginRight:24 }}>{label}</span>
              {i<1 && <div style={{ width:60, height:1, background:step>1?G.gold:`${G.gold}33`, marginRight:24, transition:"background .4s" }}/>}
            </div>
          ))}
        </div>

        <div className="sr" style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}33`, borderRadius:4, padding:52 }}>
          {step === 1 && (
            <div key="s1" className="pEnter">
              <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:4, color:G.gold, textTransform:"uppercase", marginBottom:20 }}>Personal Details</p>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:20, marginBottom:32 }}>
                <div><label style={lbl}>Full Name *</label><input value={name} onChange={e=>setName(e.target.value)} placeholder="Mr. Rajesh Kumar" style={inp()}/></div>
                <div><label style={lbl}>Phone Number *</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+91 98765 43210" style={inp()}/></div>
                <div>
  <label style={lbl}>Email Address *</label>

  <input
    value={email}
    onChange={e => setEmail(e.target.value)}
    placeholder="you@gmail.com"
    style={inp()}
  />

  <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
    <button onClick={handleEmailVerify}>
      Verify Email
    </button>

    <button onClick={checkEmailVerified}>
      I have verified
    </button>

    {emailVerified && (
      <span style={{ color: "green", marginLeft: 10 }}>
        ✔ Verified
      </span>
    )}
  </div>
</div>
              </div>
              <div style={{ height:1, background:`linear-gradient(to right,transparent,${G.gold}44,transparent)`, margin:"0 0 28px" }}/>
              {/* Flex */}
              <div style={{ display:"flex", gap:0, marginBottom:28, border:`1px solid ${G.gold}44`, borderRadius:2, overflow:"hidden", width:"fit-content" }}>
                {["dates","flexible"].map(m => (
                  <button key={m} onClick={() => setFlex(m)} style={{ background:flex===m?`linear-gradient(135deg,${G.gold},${G.goldD})`:"transparent", border:"none", color:flex===m?G.navy:G.cream, padding:"10px 24px", fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", transition:"all .25s" }}>
                    {m === "dates" ? "📅 Select Dates" : "✨ I'm Flexible"}
                  </button>
                ))}
              </div>
              {flex === "dates" ? (
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:28 }}>
                  <div><label style={lbl}>Check-In Date</label><input type="date" value={ci} min={td} onChange={e=>setCi(e.target.value)} style={inp()}/></div>
                  <div><label style={lbl}>Check-Out Date</label><input type="date" value={co} min={ci||td} onChange={e=>setCo(e.target.value)} style={inp()}/></div>
                </div>
              ) : (
                <div style={{ marginBottom:28 }}>
                  <label style={lbl}>Duration</label>
                  <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:20 }}>
                    {Object.keys(FD).map(d => (
                      <button key={d} onClick={() => setFd(d)} style={{ background:fd===d?`linear-gradient(135deg,${G.gold},${G.goldD})`:"transparent", border:`1px solid ${fd===d?G.gold:G.gold+"44"}`, color:fd===d?G.navy:G.cream, padding:"9px 20px", fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", borderRadius:2, transition:"all .25s" }}>{d}</button>
                    ))}
                  </div>
                  <label style={lbl}>Arrival Date</label>
                  <input type="date" value={ci} min={td} onChange={e=>setCi(e.target.value)} style={inp({maxWidth:280})}/>
                </div>
              )}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:20, marginBottom:28 }}>
                {[["Adults (18–59)",adults,setAdults],["Children (3–12)",children,setChildren],["Seniors (60+)",seniors,setSeniors]].map(([l,v,set]) => (
                  <div key={l}><label style={lbl}>{l}</label>
                    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                      <button onClick={() => set(Math.max(0,v-1))} style={inp({width:38,height:38,padding:0,textAlign:"center",fontSize:20,cursor:"pointer"})}>−</button>
                      <span style={{ fontFamily:"'Cinzel',serif", fontSize:22, color:G.gold, minWidth:28, textAlign:"center" }}>{v}</span>
                      <button onClick={() => set(v+1)} style={inp({width:38,height:38,padding:0,textAlign:"center",fontSize:20,cursor:"pointer"})}>+</button>
                    </div>
                  </div>
                ))}
              </div>
              {tg > 0 && (
                <div style={{ marginBottom:28 }}>
                  <label style={lbl}>Guest Member Names (for service tracking)</label>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                    {mnames.map((m,i) => (
                      <input key={i} value={m} onChange={e => { const a=[...mnames]; a[i]=e.target.value; setMnames(a); }} placeholder={`Guest ${i+1} Name`} style={inp({fontSize:13})}/>
                    ))}
                  </div>
                </div>
              )}
              {nights > 0 && (
                <div style={{ borderTop:`1px solid ${G.gold}33`, paddingTop:20, marginBottom:28, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div>
                    <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}88` }}>{nights} night{nights>1?"s":""} · {adults} adult{adults>1?"s":""}{children>0?` · ${children} child`:""}{seniors>0?` · ${seniors} senior`:""}</p>
                    <p style={{ fontFamily:"'Lato',sans-serif", fontSize:11, color:`${G.cream}55`, marginTop:4 }}>₹8,000/night · ₹500/child · ₹300/senior · Weekends +20%</p>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, color:G.gold, marginBottom:4 }}>ROOM TOTAL</p>
                    <p style={{ fontFamily:"'Playfair Display',serif", fontSize:34, color:G.goldL }}>₹{price.toLocaleString("en-IN")}</p>
                  </div>
                </div>
              )}
              <button disabled={!ok1} onClick={() => setStep(2)} className="gbtn" style={{ ...btnP, opacity:ok1?1:.4, cursor:ok1?"pointer":"default" }}>Continue to Payment →</button>
              {!ok1 && <p style={{ color:`${G.gold}88`, fontSize:12, marginTop:10, fontFamily:"'Lato',sans-serif" }}>* Fill Name, Phone, Email and select dates + at least 1 guest.</p>}
            </div>
          )}
          {step === 2 && (
            <div key="s2" className="pEnter">
              <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:26, color:G.goldL, marginBottom:28 }}>Select Payment Method</h3>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:32 }}>
                {[{id:"cash",icon:"💵",l:"Cash at Reception",d:"Pay at front desk on arrival"},{id:"online",icon:"📱",l:"Online Payment",d:"UPI / Net Banking / Wallets"},{id:"credit",icon:"💳",l:"Credit / Debit Card",d:"Visa, Mastercard, Amex"},{id:"mixed",icon:"🔀",l:"Mixed Payment",d:"Combine multiple methods"}].map(o => (
                  <button key={o.id} onClick={() => setPay(o.id)} className="clift" style={{ background:pay===o.id?`${G.gold}22`:"transparent", border:`1px solid ${pay===o.id?G.gold:G.gold+"33"}`, color:G.cream, padding:22, textAlign:"left", cursor:"pointer", borderRadius:2 }}>
                    <p style={{ fontFamily:"'Cinzel',serif", fontSize:13, marginBottom:6 }}>{o.icon} {o.l}</p>
                    <p style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>{o.d}</p>
                  </button>
                ))}
              </div>
              <div style={{ background:G.navy, border:`1px solid ${G.gold}33`, borderRadius:4, padding:24, marginBottom:32 }}>
                <h4 style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:16 }}>BOOKING SUMMARY</h4>
                {[["Guest",name],["Phone",phone],["Email",email],["Room",`Grand Deluxe Suite · ${nights} nights`],["Room Total",`₹${price.toLocaleString("en-IN")}`],["Extra Services","Billed at checkout"]].map(([k,v]) => (
                  <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${G.gold}22` }}>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}88` }}>{k}</span>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>{v}</span>
                  </div>
                ))}
              </div>
              <div style={{ display:"flex", gap:16 }}>
                <button onClick={() => setStep(1)} style={{ background:"transparent", color:G.gold, border:`1px solid ${G.gold}`, padding:"13px 32px", fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:3, textTransform:"uppercase", cursor:"pointer", borderRadius:2 }}>← Back</button>
                <button disabled={!pay} onClick={book} className="gbtn" style={{ ...btnP, opacity:pay?1:.4, cursor:pay?"pointer":"default" }}>Confirm Reservation ✦</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── GUEST VAULT ──────────────────────────────────────────────────────────────
// getBooking is passed from App's useRef — guaranteed to always find new bookings
function GuestVault({ getBooking, updateBooking }) {
  const [gid, setGid] = useState("");
  const [pw, setPw]   = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [guest, setGuest]       = useState(null);
  const [err, setErr]           = useState("");
  const [tab, setTab]           = useState("overview");
  const [ocat, setOcat]         = useState(0);
  const [cart, setCart]         = useState([]);
  const [placed, setPlaced]     = useState(false);
  const [pendingOrders, setPO]  = useState([]);
  useScrollReveal();

  function login() {
    const k = gid.trim().toUpperCase();
    if (!k) { setErr("Please enter your Guest ID."); return; }
    const g = getBooking(k); // ← reads from App's useRef registry
    if (!g) { setErr(`Guest ID "${k}" not found. Please check your booking confirmation.`); return; }
    const enteredPw = pw.trim();
    if (g.password !== enteredPw) { setErr("Incorrect password. Please check your booking confirmation."); return; }
    setGuest({ ...g, id: k });
    setLoggedIn(true);
    setErr("");
  }

  function addCart(item) { setCart(p => { const x = p.find(c=>c.name===item.name); if(x) return p.map(c=>c.name===item.name?{...c,qty:c.qty+1}:c); return [...p,{...item,qty:1}]; }); }
  function rmCart(name)  { setCart(p => p.filter(c => c.name !== name)); }
  function placeOrder() {
    if (!cart.length) return;
    const today = new Date().toISOString().split("T")[0];
    const ns = cart.map(c => ({ date:today, item:c.name, category:"Dining", qty:c.qty, rate:c.price, member:"Room Service" }));
    const ug = { ...guest, services: [...(guest.services||[]), ...ns] };
    setGuest(ug);
    updateBooking(ug); // keep registry in sync
    const ref = "ORD" + Math.floor(1000 + Math.random() * 9000);
    setPO(p => [...p, { ref, items:[...cart], time:new Date().toLocaleTimeString() }]);
    setCart([]);
    setPlaced(true);
    setTimeout(() => setPlaced(false), 4000);
  }

  const catC = { Dining:"#F0A04B", Spa:"#9B7FD4", Bar:"#E57373", Transport:"#4FC3F7", Premium:"#C9A84C", Convenience:"#81C784" };

  if (!loggedIn) return (
    <section style={{ background:G.navy, padding:"100px 5%", minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div className="pg" style={{ maxWidth:480, width:"100%", background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}44`, borderRadius:4, padding:"64px 52px" }}>
        <div style={{ textAlign:"center", marginBottom:36 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontSize:40, color:G.gold, marginBottom:8, animation:"floatY 3s ease infinite" }}>✦</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:34, color:G.goldL, marginBottom:6 }}>The Royal Vault</h2>
          <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:16, color:`${G.cream}88`, fontStyle:"italic" }}>Your private sanctuary of services & billing</p>
          <Div/>
        </div>
        <div style={{ marginBottom:20 }}><label style={lbl}>Guest ID</label><input value={gid} onChange={e=>setGid(e.target.value)} placeholder="e.g. ROYAL1234" style={inp()}/></div>
        <div style={{ marginBottom:28 }}><label style={lbl}>Access Password</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="••••••••" style={inp()} onKeyDown={e=>e.key==="Enter"&&login()}/></div>
        {err && (
          <div style={{ background:"#E5737322", border:"1px solid #E5737355", borderRadius:2, padding:"10px 14px", marginBottom:16 }}>
            <p style={{ color:"#E57373", fontSize:13, fontFamily:"'Lato',sans-serif" }}>{err}</p>
          </div>
        )}
        <button onClick={login} className="gbtn" style={{ width:"100%", ...btnP, padding:17 }}>Enter The Vault</button>
        <p style={{ textAlign:"center", marginTop:24, fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}44`, lineHeight:1.9 }}>
          Your ID & password are shown in your booking confirmation.<br/>
          Demo: ID = <span style={{color:G.gold}}>ROYAL001</span> · Password = <span style={{color:G.gold}}>guest123</span>
        </p>
      </div>
    </section>
  );

  // ── LOGGED IN ─────────────────────────────────────────────────────────────
  const svct   = (guest.services||[]).reduce((s,x) => s + x.qty * x.rate, 0);
  const rmt    = calcRoomPrice(guest.checkIn, guest.checkOut, guest.adults||1, guest.children||0, guest.seniors||0);
  const grand  = svct + rmt;
  const nights = nts(guest.checkIn, guest.checkOut);
  const cats   = [...new Set((guest.services||[]).map(s => s.category))];
  const svcLen = (guest.services||[]).length;

  return (
    <section style={{ background:G.navy, padding:"100px 5%", minHeight:"100vh" }}>
      <div style={{ maxWidth:1060, margin:"0 auto" }}>

        {/* Header */}
        <div className="sr" style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:32 }}>
          <div>
            <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:5, color:G.gold, marginBottom:6 }}>✦ THE ROYAL VAULT</p>
            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, color:G.goldL }}>Welcome, {guest.name}</h2>
            <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77`, marginTop:5 }}>
              ID: {guest.id} · {guest.room} · {guest.phone} · {guest.email}
            </p>
          </div>
          <button onClick={() => { setLoggedIn(false); setGuest(null); setGid(""); setPw(""); setCart([]); }} style={{ background:"transparent", border:`1px solid ${G.gold}55`, color:G.gold, padding:"10px 20px", fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", borderRadius:2, transition:"all .25s" }}>Sign Out</button>
        </div>

        {/* Stat cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:28 }}>
          {[{l:"Check-In",v:guest.checkIn,ic:"📅"},{l:"Check-Out",v:guest.checkOut,ic:"🏁"},{l:"Duration",v:`${nights} Night${nights>1?"s":""}`,ic:"🌙"},{l:"Outstanding",v:`₹${grand.toLocaleString("en-IN")}`,ic:"💰",hi:true}].map((c,i) => (
            <div key={c.l} className={`sr-z d${i+1} clift`} style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${c.hi?G.gold:G.gold+"33"}`, borderRadius:4, padding:22, boxShadow:c.hi?`0 0 28px ${G.gold}22`:"none" }}>
              <div style={{ fontSize:24, marginBottom:8 }}>{c.ic}</div>
              <p style={{ fontFamily:"'Cinzel',serif", fontSize:9, letterSpacing:3, color:G.gold, textTransform:"uppercase", marginBottom:6 }}>{c.l}</p>
              <p style={{ fontFamily:c.hi?"'Playfair Display',serif":"'Lato',sans-serif", fontSize:c.hi?22:15, color:c.hi?G.goldL:G.cream }}>{c.v}</p>
            </div>
          ))}
        </div>

        {/* Party members */}
        {(guest.members||[]).length > 0 && (
          <div className="sr" style={{ background:G.navyM, border:`1px solid ${G.gold}22`, borderRadius:4, padding:"14px 22px", marginBottom:20, display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" }}>
            <span style={{ fontFamily:"'Cinzel',serif", fontSize:9, letterSpacing:3, color:G.gold }}>PARTY MEMBERS:</span>
            {(guest.members||[]).map((m,i) => (
              <span key={i} style={{ background:`${G.gold}22`, border:`1px solid ${G.gold}44`, borderRadius:2, padding:"4px 12px", fontFamily:"'Lato',sans-serif", fontSize:12, color:G.cream }}>{m}</span>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display:"flex", gap:0, borderBottom:`1px solid ${G.gold}33`, marginBottom:28 }}>
          {[["overview","📊 Overview"],["services","🛎️ Services Used"],["bill","📜 Full Bill"],["order","🍽️ Order Room Service"]].map(([id,l]) => (
            <button key={id} onClick={() => setTab(id)} style={{ background:"none", border:"none", borderBottom:tab===id?`2px solid ${G.gold}`:"2px solid transparent", color:tab===id?G.gold:`${G.cream}77`, padding:"12px 20px", fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", marginBottom:-1, transition:"color .25s,border-color .25s" }}>{l}</button>
          ))}
        </div>

        {/* ── OVERVIEW ── */}
        {tab === "overview" && (
          <div key="ov" className="pEnter" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            <div style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}33`, borderRadius:4, padding:28 }}>
              <h4 style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:20, textTransform:"uppercase" }}>Spending by Category</h4>
              {svcLen === 0 ? (
                <div style={{ textAlign:"center", padding:"24px 0" }}>
                  <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:16, color:`${G.cream}44`, fontStyle:"italic" }}>No services used yet.</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}33`, marginTop:8 }}>Enjoy your stay — services will appear here once used.</p>
                </div>
              ) : (
                [["Room Charges", rmt], ...cats.map(c => [c, (guest.services||[]).filter(s=>s.category===c).reduce((s,x)=>s+x.qty*x.rate,0)])].map(([l,a],i) => {
                  const pct = grand > 0 ? (a/grand)*100 : 0;
                  return (
                    <div key={l} className="itemIn" style={{ animationDelay:`${i*.1}s`, marginBottom:18 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:7 }}>
                        <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>{l}</span>
                        <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:catC[l]||G.gold }}>₹{a.toLocaleString("en-IN")}</span>
                      </div>
                      <div style={{ height:5, background:`${G.cream}18`, borderRadius:3 }}>
                        <div style={{ height:"100%", width:`${pct}%`, background:`linear-gradient(to right,${catC[l]||G.gold},${catC[l]||G.goldL})`, borderRadius:3, transition:"width 1s cubic-bezier(.22,1,.36,1)" }}/>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}33`, borderRadius:4, padding:28 }}>
              <h4 style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:20, textTransform:"uppercase" }}>Bill Summary</h4>
              <div style={{ display:"flex", justifyContent:"space-between", padding:"9px 0", borderBottom:`1px solid ${G.gold}22` }}>
                <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}bb` }}>Room Charges</span>
                <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>₹{rmt.toLocaleString("en-IN")}</span>
              </div>
              {svcLen === 0 ? (
                <div style={{ padding:"16px 0", borderBottom:`1px solid ${G.gold}22` }}>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}44`, fontStyle:"italic" }}>No services used yet</p>
                </div>
              ) : (
                cats.map(c => (
                  <div key={c} style={{ display:"flex", justifyContent:"space-between", padding:"9px 0", borderBottom:`1px solid ${G.gold}22` }}>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}bb` }}>{c}</span>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>₹{(guest.services||[]).filter(s=>s.category===c).reduce((s,x)=>s+x.qty*x.rate,0).toLocaleString("en-IN")}</span>
                  </div>
                ))
              )}
              <div style={{ display:"flex", justifyContent:"space-between", paddingTop:16, marginTop:4 }}>
                <span style={{ fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:2, color:G.gold }}>GRAND TOTAL</span>
                <span style={{ fontFamily:"'Playfair Display',serif", fontSize:26, color:G.goldL }}>₹{grand.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        )}

        {/* ── SERVICES ── */}
        {tab === "services" && (
          <div key="sv" className="pEnter">
            {svcLen === 0 ? (
              <div style={{ textAlign:"center", padding:"60px 20px", background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}22`, borderRadius:4 }}>
                <div style={{ fontSize:48, marginBottom:16 }}>🛎️</div>
                <p style={{ fontFamily:"'Playfair Display',serif", fontSize:24, color:G.goldL, marginBottom:8 }}>No Services Used Yet</p>
                <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:16, color:`${G.cream}66`, fontStyle:"italic", marginBottom:20 }}>Services you avail during your stay will be tracked here in real-time.</p>
                <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}55` }}>You can order room service directly from the <strong style={{color:G.gold}}>Order Room Service</strong> tab.</p>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {(guest.services||[]).map((s,i) => (
                  <div key={i} className="itemIn clift" style={{ animationDelay:`${i*.06}s`, background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}22`, borderRadius:4, padding:"16px 22px", display:"grid", gridTemplateColumns:"96px 1fr 110px auto auto auto", alignItems:"center", gap:12 }}>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:11, color:`${G.cream}55` }}>{s.date}</span>
                    <div>
                      <p style={{ fontFamily:"'Lato',sans-serif", fontSize:14, color:G.cream }}>{s.item}</p>
                      <div style={{ display:"flex", gap:8, marginTop:3 }}>
                        <span style={{ fontFamily:"'Lato',sans-serif", fontSize:10, color:catC[s.category]||G.gold }}>{s.category}</span>
                        <span style={{ fontFamily:"'Lato',sans-serif", fontSize:10, color:`${G.cream}55` }}>·</span>
                        <span style={{ fontFamily:"'Lato',sans-serif", fontSize:10, color:`${G.cream}77` }}>{s.member||"Room Service"}</span>
                      </div>
                    </div>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>Qty: {s.qty}</span>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>₹{s.rate.toLocaleString("en-IN")}/ea</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:G.goldL, minWidth:92, textAlign:"right" }}>₹{(s.qty*s.rate).toLocaleString("en-IN")}</span>
                  </div>
                ))}
                <div style={{ display:"flex", justifyContent:"flex-end", paddingTop:16 }}>
                  <span style={{ fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:2, color:G.gold, marginRight:20 }}>SERVICES TOTAL</span>
                  <span style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:G.goldL }}>₹{svct.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── FULL BILL ── */}
        {tab === "bill" && (
          <div key="bl" className="pEnter">
            <div style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}44`, borderRadius:4, padding:"52px 56px" }}>
              <div style={{ textAlign:"center", marginBottom:36 }}>
                <p style={{ fontFamily:"'Cinzel',serif", fontSize:14, letterSpacing:7, color:G.gold }}>✦ ROYAL PALACE ✦</p>
                <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:13, color:`${G.cream}66`, letterSpacing:3, marginTop:4 }}>HYDERABAD'S FINEST LUXURY RETREAT</p>
                <Div/>
                <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:28, color:G.goldL }}>FOLIO / INVOICE</h3>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24, marginBottom:28 }}>
                <div>
                  <p style={{...lbl, marginBottom:8}}>GUEST DETAILS</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:14, color:G.cream }}>{guest.name}</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77` }}>ID: {guest.id}</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77` }}>{guest.phone} · {guest.email}</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77` }}>{guest.room}</p>
                </div>
                <div style={{ textAlign:"right" }}>
                  <p style={{...lbl, marginBottom:8}}>STAY DETAILS</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77` }}>Check-In: {guest.checkIn}</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77` }}>Check-Out: {guest.checkOut}</p>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77` }}>{nights} Nights</p>
                </div>
              </div>
              <div style={{ borderTop:`1px solid ${G.gold}33`, borderBottom:`1px solid ${G.gold}33`, padding:"8px 0" }}>
                <div style={{ display:"grid", gridTemplateColumns:"90px 1fr 60px 110px 110px", gap:10, padding:"6px 0" }}>
                  {["Date","Description","Qty","Rate","Amount"].map(h => <span key={h} style={{ fontFamily:"'Cinzel',serif", fontSize:9, letterSpacing:2, color:G.gold }}>{h}</span>)}
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"90px 1fr 60px 110px 110px", gap:10, padding:"12px 0", borderBottom:`1px solid ${G.gold}11` }}>
                <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}55` }}>{guest.checkIn}</span>
                <div><p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>Grand Deluxe Suite Accommodation</p><p style={{ fontFamily:"'Lato',sans-serif", fontSize:10, color:`${G.gold}88` }}>Room Charges</p></div>
                <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>{nights}</span>
                <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>8,000+</span>
                <span style={{ fontFamily:"'Playfair Display',serif", fontSize:14, color:G.goldL, textAlign:"right" }}>₹{rmt.toLocaleString("en-IN")}</span>
              </div>
              {svcLen === 0 ? (
                <div style={{ padding:"16px 0", borderBottom:`1px solid ${G.gold}11` }}>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}44`, fontStyle:"italic" }}>— No additional services used yet —</p>
                </div>
              ) : (
                (guest.services||[]).map((s,i) => (
                  <div key={i} style={{ display:"grid", gridTemplateColumns:"90px 1fr 60px 110px 110px", gap:10, padding:"10px 0", borderBottom:`1px solid ${G.gold}11` }}>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}55` }}>{s.date}</span>
                    <div><p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>{s.item}</p><div style={{display:"flex",gap:8}}><p style={{ fontFamily:"'Lato',sans-serif", fontSize:10, color:catC[s.category]||G.gold }}>{s.category}</p><p style={{ fontFamily:"'Lato',sans-serif", fontSize:10, color:`${G.cream}55` }}> · {s.member}</p></div></div>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>{s.qty}</span>
                    <span style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}77` }}>₹{s.rate.toLocaleString("en-IN")}</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:14, color:G.goldL, textAlign:"right" }}>₹{(s.qty*s.rate).toLocaleString("en-IN")}</span>
                  </div>
                ))
              )}
              <div style={{ marginTop:24, display:"flex", justifyContent:"flex-end" }}>
                <div style={{ minWidth:300 }}>
                  {[["Room Subtotal",rmt],["Services Subtotal",svct]].map(([l,a]) => (
                    <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${G.gold}22` }}>
                      <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}aa` }}>{l}</span>
                      <span style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>₹{a.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                  <div style={{ display:"flex", justifyContent:"space-between", paddingTop:16, borderTop:`1px solid ${G.gold}44`, marginTop:8 }}>
                    <span style={{ fontFamily:"'Cinzel',serif", fontSize:12, letterSpacing:2, color:G.gold }}>GRAND TOTAL</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:28, color:G.goldL }}>₹{grand.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
              <div style={{ textAlign:"center", marginTop:36, paddingTop:24, borderTop:`1px solid ${G.gold}22` }}>
                <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:14, color:`${G.cream}55`, fontStyle:"italic" }}>Thank you for choosing Royal Palace. It has been our honour to serve you.</p>
                <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:4, color:G.gold, marginTop:8 }}>✦ ROYAL PALACE, HYDERABAD ✦</p>
              </div>
            </div>
          </div>
        )}

        {/* ── ORDER ROOM SERVICE ── */}
        {tab === "order" && (
          <div key="ord" className="pEnter" style={{ display:"grid", gridTemplateColumns:"1fr 300px", gap:24 }}>
            <div>
              {placed && (
                <div className="pEnter" style={{ background:`${G.gold}22`, border:`1px solid ${G.gold}`, borderRadius:4, padding:"14px 20px", marginBottom:20, display:"flex", gap:12, alignItems:"center" }}>
                  <span style={{ fontSize:22 }}>✅</span>
                  <div>
                    <p style={{ fontFamily:"'Cinzel',serif", fontSize:11, letterSpacing:2, color:G.gold }}>ORDER PLACED SUCCESSFULLY</p>
                    <p style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}88` }}>Estimated delivery: 30 mins. Items added to your bill.</p>
                  </div>
                </div>
              )}
              <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:20 }}>
                {ROOM_MENU.map((c,i) => (
                  <button key={i} onClick={() => setOcat(i)} style={{ background:ocat===i?`linear-gradient(135deg,${G.gold},${G.goldD})`:"transparent", border:`1px solid ${ocat===i?G.gold:G.gold+"44"}`, color:ocat===i?G.navy:G.cream, padding:"8px 16px", fontFamily:"'Lato',sans-serif", fontSize:12, cursor:"pointer", borderRadius:2, transition:"all .25s" }}>{c.cat}</button>
                ))}
              </div>
              <div key={`mc-${ocat}`} style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                {ROOM_MENU[ocat].items.map((item,i) => (
                  <div key={i} className="itemIn clift" style={{ animationDelay:`${i*.07}s`, background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}22`, borderRadius:4, padding:"14px 18px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div>
                      <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream, marginBottom:4 }}>{item.name}</p>
                      <p style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:G.goldL }}>₹{item.price}</p>
                    </div>
                    <button onClick={() => addCart(item)} className="gbtn" style={{ background:`linear-gradient(135deg,${G.gold},${G.goldD})`, border:"none", color:G.navy, width:34, height:34, borderRadius:2, fontFamily:"'Cinzel',serif", fontSize:18, cursor:"pointer" }}>+</button>
                  </div>
                ))}
              </div>
            </div>
            {/* Cart */}
            <div style={{ background:`linear-gradient(145deg,${G.navyM},${G.navyL})`, border:`1px solid ${G.gold}33`, borderRadius:4, padding:22, alignSelf:"start", position:"sticky", top:96 }}>
              <h4 style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:18, textTransform:"uppercase" }}>🛒 Your Order</h4>
              {!cart.length ? (
                <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:15, color:`${G.cream}44`, fontStyle:"italic", textAlign:"center", padding:"18px 0" }}>Cart is empty</p>
              ) : (
                <>
                  {cart.map((c,i) => (
                    <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${G.gold}22` }}>
                      <div>
                        <p style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:G.cream }}>{c.name}</p>
                        <p style={{ fontFamily:"'Lato',sans-serif", fontSize:11, color:G.gold }}>₹{c.price} × {c.qty}</p>
                      </div>
                      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                        <span style={{ fontFamily:"'Playfair Display',serif", fontSize:14, color:G.goldL }}>₹{c.price*c.qty}</span>
                        <button onClick={() => rmCart(c.name)} style={{ background:"transparent", border:"none", color:`${G.cream}55`, cursor:"pointer", fontSize:18, lineHeight:1 }}>×</button>
                      </div>
                    </div>
                  ))}
                  <div style={{ display:"flex", justifyContent:"space-between", paddingTop:14, marginBottom:18 }}>
                    <span style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:2, color:G.gold }}>SUBTOTAL</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:20, color:G.goldL }}>₹{cart.reduce((s,c)=>s+c.price*c.qty,0).toLocaleString("en-IN")}</span>
                  </div>
                  <button onClick={placeOrder} className="gbtn" style={{ width:"100%", ...btnP, padding:"13px" }}>Place Order ✦</button>
                  <p style={{ fontFamily:"'Lato',sans-serif", fontSize:11, color:`${G.cream}55`, textAlign:"center", marginTop:8 }}>Delivered to your room in ~30 mins</p>
                </>
              )}
              {pendingOrders.length > 0 && (
                <div style={{ marginTop:20, borderTop:`1px solid ${G.gold}22`, paddingTop:14 }}>
                  <p style={{ fontFamily:"'Cinzel',serif", fontSize:9, letterSpacing:3, color:G.gold, marginBottom:10 }}>ACTIVE ORDERS</p>
                  {pendingOrders.map((o,i) => (
                    <div key={i} style={{ background:`${G.gold}11`, borderRadius:2, padding:"8px 12px", marginBottom:8 }}>
                      <p style={{ fontFamily:"'Lato',sans-serif", fontSize:12, color:G.cream }}>{o.ref} · {o.time}</p>
                      <p style={{ fontFamily:"'Lato',sans-serif", fontSize:11, color:G.gold }}>{o.items.map(x=>`${x.name} ×${x.qty}`).join(", ")}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────────────────────
function Footer({ go }) {
  useScrollReveal();
  return (
    <footer style={{ background:"#040C1A", borderTop:`1px solid ${G.gold}33`, padding:"70px 5% 40px" }}>
      <div style={{ maxWidth:1200, margin:"0 auto" }}>
        <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr", gap:52, marginBottom:52 }}>
          <div className="sr-l">
            <p style={{ fontFamily:"'Cinzel',serif", fontSize:22, color:G.gold, letterSpacing:3, marginBottom:14 }}>✦ ROYAL PALACE</p>
            <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:15, color:`${G.cream}77`, fontStyle:"italic", lineHeight:1.8, maxWidth:340 }}>A timeless sanctuary of royal luxury in the heart of Hyderabad, where every guest is treated as royalty.</p>
          </div>
          <div className="sr d2">
            <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:18 }}>NAVIGATE</p>
            {[["home","Home"],["rooms","Rooms"],["services","Services"],["book","Book Now"],["vault","Royal Vault"]].map(([id,l]) => (
              <p key={id} onClick={() => go(id)} style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77`, cursor:"pointer", marginBottom:10, transition:"color .2s,transform .2s" }} onMouseOver={e=>{e.target.style.color=G.gold;e.target.style.transform="translateX(4px)";}} onMouseOut={e=>{e.target.style.color=`${G.cream}77`;e.target.style.transform="";}}>{l}</p>
            ))}
          </div>
          <div className="sr d3">
            <p style={{ fontFamily:"'Cinzel',serif", fontSize:10, letterSpacing:3, color:G.gold, marginBottom:18 }}>CONTACT</p>
            {["📍 Banjara Hills, Hyderabad","📞 +91 40 2345 6789","✉ stay@royalpalace.in","⏰ Open 24/7"].map(c => (
              <p key={c} style={{ fontFamily:"'Lato',sans-serif", fontSize:13, color:`${G.cream}77`, marginBottom:10 }}>{c}</p>
            ))}
          </div>
        </div>
        <div className="sr" style={{ display:"flex", justifyContent:"center", gap:16, marginBottom:36 }}>
          {[{s:"f",bg:"#1877F2",t:"Facebook"},{s:"◎",bg:"linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)",t:"Instagram"},{s:"𝕏",bg:"#111",t:"X"},{s:"⊕",bg:"#333",t:"Threads"},{s:"in",bg:"#0A66C2",t:"LinkedIn"}].map(x => (
            <a key={x.t} href="#" title={x.t} className="gbtn" style={{ width:46, height:46, borderRadius:"50%", background:x.bg, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Georgia,serif", fontSize:16, color:"#fff", textDecoration:"none", boxShadow:"0 4px 14px rgba(0,0,0,.4)" }}>{x.s}</a>
          ))}
        </div>
        <Div/>
        <p style={{ textAlign:"center", fontFamily:"'Lato',sans-serif", fontSize:12, color:`${G.cream}33`, marginTop:16 }}>© 2025 Royal Palace Hotel, Hyderabad. All Rights Reserved.</p>
      </div>
    </footer>
  );
}

// ─── APP — useRef registry is the single source of truth ─────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [pk, setPk]     = useState(0);
  const [emailVerified, setEmailVerified] = useState(false);
const [phoneVerified, setPhoneVerified] = useState(false);
const [otp, setOtp] = useState("");
useEffect(() => {
  const auth = window.auth;

  if (isSignInWithEmailLink(auth, window.location.href)) {

    let email = window.localStorage.getItem("emailForSignIn");

    if (!email) {
      email = window.prompt("Confirm your email again");
    }

    signInWithEmailLink(auth, email, window.location.href)
      .then(() => {
        setEmailVerified(true);
        alert("Email Verified ✔");
        window.localStorage.removeItem("emailForSignIn");
      })
      .catch((err) => {
        alert(err.message);
      });
  }
}, []);

  // ▼▼▼ THE FIX: useRef lives for the entire App lifetime — never resets ▼▼▼
  const registry = useRef({ ...MOCK_GUESTS }); // pre-loaded with demo guest
 useEffect(() => {
  const auth = window.auth;

  if (isSignInWithEmailLink(auth, window.location.href)) {

    let email = window.localStorage.getItem("emailForSignIn");

    // 🔥 SAFETY FIX
    if (!email) {
      email = window.prompt("Please enter your email again");

      if (!email) {
        alert("Email is required for verification");
        return;
      }
    }

    signInWithEmailLink(auth, email, window.location.href)
      .then(() => {
        setEmailVerified(true);
        alert("Email Verified ✔");
        window.localStorage.removeItem("emailForSignIn");
      })
      .catch((err) => {
        alert(err.message);
      });
  }
}, []);

  const saveBooking = (b) => {
  const key = b.id.toUpperCase();

  // Save in memory
  registry.current[key] = b;

  // Save in localStorage
  const existing = JSON.parse(localStorage.getItem("bookings")) || {};
  existing[key] = b;
  localStorage.setItem("bookings", JSON.stringify(existing));
};
  const updateBooking= (b) => { registry.current[b.id.toUpperCase()] = b; };
  const getBooking = (id) => {
  const key = id.toUpperCase();

  // Check memory first
  if (registry.current[key]) {
    return registry.current[key];
  }

  // Check localStorage
  const stored = JSON.parse(localStorage.getItem("bookings")) || {};

  if (stored[key]) {
    // restore into memory
    registry.current[key] = stored[key];
    return stored[key];
  }
  

  return null;
  };
async function handleEmailVerify() {
  try {
    if (!email || email.trim() === "") {
      alert("Please enter email first");
      return;
    }

    const actionCodeSettings = {
      url: window.location.href,
      handleCodeInApp: true
    };

    await sendSignInLinkToEmail(auth, email, actionCodeSettings);

    localStorage.setItem("emailForSignIn", email);

    alert("Verification link sent!");
  } catch (err) {
    alert(err.message);
  }
}
async function checkEmailVerified() {
  const auth = window.auth;
  const user = auth.currentUser;

  if (!user) {
    alert("No user found");
    return;
  }

  await user.reload();

  if (user.emailVerified) {
    setEmailVerified(true);
    alert("Email verified ✔");
  } else {
    alert("Not verified yet ❌");
  }
}

  // ▲▲▲ No window, no module globals, no state — just a stable ref ▲▲▲

  useEffect(() => { injectStyles(); }, []);
  function go(p) { setPage(p); setPk(x=>x+1); window.scrollTo({ top:0, behavior:"smooth" }); }

  return (
    <div style={{ minHeight:"100vh", background:G.navy }}>
      <Navbar active={page} go={go}/>
      <div key={pk} className="pg">
        {page==="home"     && <><Hero go={go}/><RoomsSection go={go}/><ServicesSection/><Footer go={go}/></>}
        {page==="rooms"    && <><div style={{paddingTop:72}}><RoomsSection go={go}/></div><Footer go={go}/></>}
        {page==="services" && <><div style={{paddingTop:72}}><ServicesSection/></div><Footer go={go}/></>}
        {page==="book"     && <><div style={{paddingTop:72}}><BookingSection 
  onBooked={saveBooking}
  handleEmailVerify={handleEmailVerify}
  checkEmailVerified={checkEmailVerified}
  emailVerified={emailVerified}
  phoneVerified={phoneVerified}
/></div><Footer go={go}/></>}
        {page==="vault"    && <><div style={{paddingTop:72}}><GuestVault getBooking={getBooking} updateBooking={updateBooking}/></div><Footer go={go}/></>}
      </div>
    </div>
  );
}
