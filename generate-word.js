const fs = require("fs");

async function generateDailyHindiWord() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in GitHub Secrets.");
  }

  const today = new Date().toISOString().split("T")[0];

  const prompt = `Generate one useful Hindi vocabulary word for learners (Date seed: ${today}). 
  Return ONLY valid JSON with these exact keys:
  {
    "hindi": "Devanagari word",
    "translit": "English transliteration",
    "meaning": "English meaning",
    "exampleHi": "Simple Hindi sentence using the word",
    "exampleEn": "Transliteration — English translation",
    "imagePrompt": "Short 10-word visual description for a clean flat illustration, no text"
  }`;

  const url = `https://googleapis.com{apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API failed (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const wordData = JSON.parse(data.candidates[0].content.parts[0].text);

  // Build free AI image URL using Pollinations.ai
  const encodedPrompt = encodeURIComponent(
    `${wordData.imagePrompt}, warm minimalist vector illustration, clean background, no text`
  );
  wordData.image = '';//`https://pollinations.ai{encodedPrompt}?width=600&height=450&nologo=true`;
  wordData.date = today;

  fs.writeFileSync("daily-word.json", JSON.stringify(wordData, null, 2));
  console.log("Successfully generated:", wordData.hindi, "-", wordData.meaning);
}

generateDailyHindiWord();
