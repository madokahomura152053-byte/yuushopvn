import { GoogleGenAI } from "@google/genai";

async function findIP() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "What is the real IP address of yuushopvn.com? It is hosted on Hostinger.",
    config: {
      tools: [{ googleSearch: {} }],
    },
  });
  console.log(response.text);
}

findIP();
