import { GoogleGenAI } from "@google/genai";

/**
 * Хелперы Gemini API (только сервер: route handlers, server actions, боты).
 * Модель: gemini-2.5-flash — быстрая, дешёвая, с vision и JSON-режимом.
 */

export const GEMINI_MODEL = "gemini-2.5-flash";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export type ImageMediaType =
  | "image/jpeg"
  | "image/png"
  | "image/gif"
  | "image/webp";

/**
 * Текстовый запрос: рецепты, нормализация голосового ввода улова,
 * генерация уведомлений и т.п.
 */
export async function askGemini(
  prompt: string,
  options?: { system?: string; maxTokens?: number }
): Promise<string> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      ...(options?.system ? { systemInstruction: options.system } : {}),
      maxOutputTokens: options?.maxTokens ?? 4096,
    },
  });
  return response.text ?? "";
}

/**
 * Vision-запрос: анализ изображения в base64 (без префикса data:).
 * Основной кейс — проверка фото лицензии рыбака.
 */
export async function askGeminiVision(params: {
  imageBase64: string;
  mediaType: ImageMediaType;
  prompt: string;
  system?: string;
  maxTokens?: number;
  jsonMode?: boolean;
}): Promise<string> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: params.mediaType,
              data: params.imageBase64,
            },
          },
          { text: params.prompt },
        ],
      },
    ],
    config: {
      ...(params.system ? { systemInstruction: params.system } : {}),
      maxOutputTokens: params.maxTokens ?? 2048,
      ...(params.jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  });
  return response.text ?? "";
}

/**
 * Текстовый запрос со структурированным JSON-ответом
 * (нативный JSON-режим Gemini + страховочный парсер).
 */
export async function askGeminiJSON<T>(
  prompt: string,
  options?: { system?: string; maxTokens?: number }
): Promise<T> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      ...(options?.system ? { systemInstruction: options.system } : {}),
      maxOutputTokens: options?.maxTokens ?? 4096,
      responseMimeType: "application/json",
    },
  });
  return parseJsonLoose<T>(response.text ?? "");
}

/**
 * Vision-запрос с JSON-ответом — для структурированной AI-проверки лицензий:
 * { valid, license_number, full_name, expires_at, quota_kg, issues[] }.
 */
export async function askGeminiVisionJSON<T>(params: {
  imageBase64: string;
  mediaType: ImageMediaType;
  prompt: string;
  system?: string;
  maxTokens?: number;
}): Promise<T> {
  const raw = await askGeminiVision({ ...params, jsonMode: true });
  return parseJsonLoose<T>(raw);
}

/** Парсит JSON, терпимо относясь к ```json-обёрткам и тексту вокруг. */
function parseJsonLoose<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/[{[][\s\S]*[}\]]/);
    if (match) {
      return JSON.parse(match[0]) as T;
    }
    throw new Error(`Gemini вернул невалидный JSON: ${raw.slice(0, 200)}`);
  }
}
