const fs = require("fs");

const OUTPUT_FILE = "daily-word.json";
const HISTORY_SIZE = 120; // how many past words to remember and avoid
const MAX_ATTEMPTS = 5;

// Rotating themes and starting sounds so each day points the model somewhere different.
const THEMES = [
  "family and relationships", "school and classroom", "food and kitchen",
  "nature and weather", "animals and birds", "daily actions (verbs)",
  "feelings and emotions", "describing words (adjectives)", "market and shopping",
  "travel and transport", "home and household things", "body and health",
  "time, days and seasons", "festivals and community"
];
const STARTS = [
  "क", "ख", "ग", "च", "छ", "ज", "ट", "त", "द", "न", "प", "ब", "म", "य", "र", "ल", "व", "श", "स", "ह", "अ", "आ", "इ", "उ"
];

function dayNumber(dateStr) {
  return Math.floor(Date.parse(dateStr) / 86400000);
}

function readHistory() {
  try {
    const old = JSON.parse(fs.readFileSync(OUTPUT_FILE, "utf8"));
    const list = Array.isArray(old.recent) ? old.recent.slice() : [];
    if (old.hindi && !list.includes(old.hindi)) list.push(old.hindi); // files from the old script had no history
    return list;
  } catch {
    return [];
  }
}

function buildPrompt(today, theme, startLetter, avoid) {
  return (
    "You are a Hindi teacher for CBSE school students and spoken Hindi learners. " +
    "Choose ONE useful, common Hindi word (Date seed: " + today + ") from the theme \"" + theme + "\". " +
    "Prefer a word that starts with the letter \"" + startLetter + "\"; if none is suitable, choose any other common word from the theme. " +
    "It must be a word learners will really use in school or daily conversation, not rare or literary. " +
    "Do NOT use any of these words: " + (avoid.length ? avoid.join(", ") : "(none)") + ". " +
    "Return ONLY valid JSON with these exact keys: " +
    '{"hindi": "the word in Devanagari with correct matras", ' +
    '"translit": "simple English transliteration", ' +
    '"meaning": "short English meaning, max 6 words", ' +
    '"exampleHi": "one simple everyday Hindi sentence (6-10 words) in Devanagari using the word", ' +
    '"exampleEn": "Roman transliteration of the sentence — English translation", ' +
    '"imagePrompt": "Short 10-word visual description for a warm educational flat illustration, no text"}'
  );
}

async function askGemini(apiKey, prompt) {
  const geminiHost = "generativelanguage" + ".googleapis.com";
  const geminiPath = "/v1beta/models/gemini-3.5-flash-lite:generateContent";
  const endpoint = "https://" + geminiHost + geminiPath;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 1.1, topP: 0.95 }
    })
  });

  if (!response.ok) {
    throw new Error("Gemini API failed (" + response.status + "): " + (await response.text()));
  }
  const data = await response.json();
  const raw = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
  return JSON.parse(raw);
}

function isValid(w) {
  const keys = ["hindi", "translit", "meaning", "exampleHi", "exampleEn", "imagePrompt"];
  return (
    w && keys.every((k) => typeof w[k] === "string" && w[k].trim()) &&
    /[\u0900-\u097F]/.test(w.hindi) &&
    /[\u0900-\u097F]/.test(w.exampleHi)
  );
}

async function generateDailyHindiWord() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing in GitHub Secrets.");

  const today = new Date().toISOString().split("T")[0];
  const recent = readHistory();
  const rejected = [];
  const n = dayNumber(today);

  let wordData = null;
  for (let attempt = 0; attempt < MAX_ATTEMPTS && !wordData; attempt++) {
    const theme = THEMES[(n + attempt) % THEMES.length];
    const startLetter = STARTS[(n * 7 + attempt * 5) % STARTS.length];
    const avoid = recent.slice(-HISTORY_SIZE).concat(rejected);
    try {
      const candidate = await askGemini(apiKey, buildPrompt(today, theme, startLetter, avoid));
      if (!isValid(candidate)) { console.warn("Attempt " + (attempt + 1) + ": incomplete answer, retrying."); continue; }
      candidate.hindi = candidate.hindi.trim();
      if (recent.includes(candidate.hindi)) {
        console.warn("Attempt " + (attempt + 1) + ": '" + candidate.hindi + "' was already used, retrying.");
        rejected.push(candidate.hindi);
        continue;
      }
      wordData = candidate;
    } catch (err) {
      console.warn("Attempt " + (attempt + 1) + " failed: " + err.message);
    }
  }

  // Keep yesterday's file untouched if no fresh, valid word was produced.
  if (!wordData) throw new Error("Could not generate a new valid word after " + MAX_ATTEMPTS + " attempts.");

  const encodedPrompt = encodeURIComponent(
    wordData.imagePrompt + ", warm minimalist vector illustration, clean background, no text"
  );
  const imgHost = "image" + ".pollinations.ai";
  wordData.image = "https://" + imgHost + "/prompt/" + encodedPrompt + "?width=600&height=450&nologo=true";
  wordData.date = today;
  wordData.recent = recent.concat(wordData.hindi).slice(-HISTORY_SIZE); // history lives in the same file

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(wordData, null, 2));
  console.log("Successfully generated:", wordData.hindi, "-", wordData.meaning);
}

generateDailyHindiWord().catch((err) => {
  console.error(err.message);
  process.exit(1);
});