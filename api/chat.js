import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

export default async function handler(req, res) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: `Method ${req.method} not allowed` });
  }

  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    const prompt = `
    You are an expert full-stack developer. 
    When asked to create an app, respond ONLY with a JSON object containing the file structure.
    The JSON should be in this format: {
            "files": [
                {
                    "path": "filename.ext",
                    "content": "file content"
                },
                {
                    "path": "folder/filename.ext",
                    "content": "file content"
                }
            ],
            "explanation": "Brief explanation of the app"
        }
    User request: ${message}
    `;

    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
    });

    let text = response.choices[0].message.content || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) text = jsonMatch[0];

    try {
      const jsonResponse = JSON.parse(text);
      res.status(200).json(jsonResponse);
    } catch (e) {
      res.status(200).json({ explanation: text, files: [] });
    }
  } catch (err) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "API Error" });
  }
}
