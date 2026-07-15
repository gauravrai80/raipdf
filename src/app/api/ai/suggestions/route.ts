import { NextRequest, NextResponse } from "next/server";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import dns from "dns";

dns.setDefaultResultOrder("ipv4first");

function cleanAndParseJson(text: string) {
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return JSON.parse(cleaned.trim());
}

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const { text, fileName } = await req.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: "No document text provided." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      const prompt = `You are an expert document assistant. Analyze this document and generate exactly 3 relevant, highly specific, and distinct questions that a user would want to ask about this specific document. Do not suggest generic questions like "What is this document about?" or "Can you summarize it?". Make them highly contextual to the actual content (e.g. referencing specific sections, policies, terms, or metrics found in the text).

Please output your response as a JSON array of strings matching the following structure:
[
  "Specific Question 1",
  "Specific Question 2",
  "Specific Question 3"
]

Ensure all questions are derived from the text. Do not include markdown code wrappers around the JSON, just the raw JSON.
Document Name: ${fileName || "document.pdf"}
Document Text:
${text.substring(0, 45000)}
`;

      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent`;
        const response = await fetch(geminiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
        });

        if (response.ok) {
          const resJson = await response.json();
          const responseText = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
          if (responseText) {
            const suggestions = cleanAndParseJson(responseText);
            if (Array.isArray(suggestions)) {
              return NextResponse.json({ success: true, suggestions });
            }
          }
        }
      } catch (err) {
        console.error("Failed to fetch suggestions from Gemini:", err);
      }
    }

    // High-fidelity fallback / Mock suggestions
    const defaultSuggestions = [
      "Summarize this document",
      "What are the key points mentioned?",
      "Can you list the main action items?"
    ];
    return NextResponse.json({ success: true, suggestions: defaultSuggestions });
  } catch (err) {
    console.error("Suggestions API Route error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
