import { db } from "./db.js";

console.log("📦 Setting up global database...");

// 1. Insert Global Cities (for the map)
console.log("🏙️ Seeding global cities...");
const insertCity = db.prepare("INSERT OR IGNORE INTO cities (name, country, lat, lng) VALUES (?, ?, ?, ?)");
const cities = [
  { name: "Lagos", country: "Nigeria", lat: 6.5244, lng: 3.3792 },
  { name: "London", country: "UK", lat: 51.5072, lng: -0.1276 },
  { name: "San Francisco", country: "USA", lat: 37.7749, lng: -122.4194 },
  { name: "New York", country: "USA", lat: 40.7128, lng: -74.006 },
  { name: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  { name: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832 },
  { name: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198 },
  { name: "Remote", country: "Global", lat: 0, lng: 0 },
];
for (const c of cities) insertCity.run(c.name, c.country, c.lat, c.lng);

console.log("✅ Cities added.");
console.log("🚀 Next step: Run 'node seed.js' to fetch real global jobs from Greenhouse.");