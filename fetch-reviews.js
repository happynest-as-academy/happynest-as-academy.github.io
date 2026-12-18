// Fetches the Google Business Profile rating + latest reviews via the Places API (New)
// and writes reviews.json. Run by .github/workflows/update-reviews.yml (needs Node 18+).
// Secrets: GOOGLE_PLACES_API_KEY, GOOGLE_PLACE_ID. Google returns at most 5 reviews per call.
const fs = require("fs");

async function main() {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!key || !placeId) throw new Error("Set GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID in GitHub Secrets.");

  const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`, {
    headers: {
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "rating,userRatingCount,reviews,googleMapsUri"
    }
  });
  if (!res.ok) throw new Error(`Places API failed (${res.status}): ${await res.text()}`);
  const p = await res.json();

  const out = {
    updated: new Date().toISOString().slice(0, 10),
    placeUrl: "https://share.google/l1zr99law1p3A25Mh",
    rating: p.rating ?? null,
    total: p.userRatingCount ?? null,
    reviews: (p.reviews || [])
      .filter((r) => r.text && r.text.text && (r.rating || 0) >= 4) // show 4-5 star reviews only
      .map((r) => ({
        author: r.authorAttribution?.displayName || "Google user",
        rating: r.rating,
        text: r.text.text.trim(),
        when: r.relativePublishTimeDescription || "",
        url: r.authorAttribution?.uri || p.googleMapsUri || ""
      }))
  };
  fs.writeFileSync("reviews.json", JSON.stringify(out, null, 2) + "\n");
  console.log(`Saved ${out.reviews.length} reviews (rating ${out.rating}, total ${out.total}).`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
