const fs = require("fs");

async function generateDailyHindiWord() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in GitHub Secrets.");
  }

  const today = new Date().toISOString().split("T")[0];

  const prompt =
    "Generate one useful Hindi vocabulary word suitable for CBSE school students and spoken Hindi learners (Date seed: " +
    today +
    "). Return ONLY valid JSON with these exact keys: " +
    '{"hindi": "Devanagari word", "translit": "English transliteration", "meaning": "English meaning", "exampleHi": "Simple everyday Hindi sentence using the word", "exampleEn": "Transliteration — English translation", "imagePrompt": "Short 10-word visual description for a warm educational flat illustration, no text"}';

  const geminiHost = "generativelanguage" + ".googleapis.com";
  const geminiPath = "/v1beta/models/gemini-3.5-flash-lite:generateContent";
  const endpoint = "https://" + geminiHost + geminiPath;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error("Gemini API failed (" + response.status + "): " + errorText);
  }

  const data = await response.json();
  const wordData = JSON.parse(data.candidates[0].content.parts[0].text);

  const encodedPrompt = encodeURIComponent(
    wordData.imagePrompt + ", warm minimalist vector illustration, clean background, no text"
  );

  const imgHost = "image" + ".pollinations.ai";
  wordData.image =
    "https://" +
    imgHost +
    "/prompt/" +
    encodedPrompt +
    "?width=600&height=450&nologo=true";
  wordData.date = today;

  fs.writeFileSync("daily-word.json", JSON.stringify(wordData, null, 2));
  console.log("Successfully generated:", wordData.hindi, "-", wordData.meaning);
}

generateDailyHindiWord();
