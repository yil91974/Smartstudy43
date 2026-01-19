import OpenAI from "openai";
import { z } from "zod";

const hasApiKey = !!process.env.OPENAI_API_KEY;

if (!hasApiKey) {
  console.warn("OPENAI_API_KEY is missing. AI features will be disabled.");
}

const openai = hasApiKey
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export async function callOpenAI<T>(
  prompt: string,
  schema: z.ZodType<T>,
  retries = 1
): Promise<T> {
  if (!openai) {
    throw new Error("AI features are disabled. Please configure OPENAI_API_KEY to enable them.");
  }
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that extracts task data into JSON format. Strictly follow the provided schema.",
        },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("Empty response from OpenAI");

    const parsed = JSON.parse(content);
    return schema.parse(parsed);
  } catch (error) {
    if (retries > 0) {
      console.log("OpenAI validation failed, retrying...");
      return callOpenAI(prompt, schema, retries - 1);
    }
    throw error;
  }
}

export function isAIEnabled(): boolean {
  return hasApiKey;
}
