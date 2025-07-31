import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import * as path from "path";

// Initialize Gemini AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface AccountContext {
  adAccountName: string;
  productLine?: string;
  targetMarket?: string;
  performanceGoals?: string;
}

export interface VideoAdAnalysis {
  ad_type: "video";
  target_user_and_use_case: { tag: string; explanation: string };
  core_product_functionality: { tag: string; explanation: string };
  emotional_and_messaging_appeal: { tag: string; explanation: string };
  visual_and_audio_style: { tag: string; explanation: string };
}

export interface StaticAdAnalysis {
  ad_type: "static";
  visual_theme_and_mood: { tag: string; explanation: string };
  core_message_or_benefit_highlighted: { tag: string; explanation: string };
  key_visual_elements: { tag: string; explanation: string };
  content_structure: { tag: string; explanation: string };
}

export type CreativeAnalysis = VideoAdAnalysis | StaticAdAnalysis;

export async function downloadAsset(url: string, outputPath: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download asset: ${response.statusText}`);
  }
  
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  fs.writeFileSync(outputPath, buffer);
}

export function detectAssetType(filePath: string): "video" | "image" {
  const ext = path.extname(filePath).toLowerCase();
  const videoExtensions = ['.mp4', '.avi', '.mov', '.webm', '.mkv'];
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  
  if (videoExtensions.includes(ext)) {
    return "video";
  } else if (imageExtensions.includes(ext)) {
    return "image";
  } else {
    // Try to detect by mime type or default to image
    return "image";
  }
}

export async function analyzeCreative(
  assetPath: string,
  assetType: "video" | "image",
  context: AccountContext
): Promise<CreativeAnalysis> {
  try {

    // Read the asset file
    const assetBytes = fs.readFileSync(assetPath);
    
    // Determine MIME type based on file extension for better accuracy
    let mimeType: string;
    if (assetType === "video") {
      const ext = path.extname(assetPath).toLowerCase();
      switch (ext) {
        case '.mp4': mimeType = "video/mp4"; break;
        case '.mov': mimeType = "video/quicktime"; break;
        case '.avi': mimeType = "video/x-msvideo"; break;
        case '.webm': mimeType = "video/webm"; break;
        default: mimeType = "video/mp4"; // Default to mp4
      }
    } else {
      const ext = path.extname(assetPath).toLowerCase();
      switch (ext) {
        case '.png': mimeType = "image/png"; break;
        case '.gif': mimeType = "image/gif"; break;
        case '.webp': mimeType = "image/webp"; break;
        default: mimeType = "image/jpeg"; // Default to jpeg
      }
    }
    
    // Build context string
    const contextString = `
Account Context:
- Ad Account: ${context.adAccountName}
${context.productLine ? `- Product Line: ${context.productLine}` : ''}
${context.targetMarket ? `- Target Market: ${context.targetMarket}` : ''}
${context.performanceGoals ? `- Performance Goals: ${context.performanceGoals}` : ''}
    `.trim();

    // Create the prompt based on asset type
    let prompt: string;
    let schema: any;

    if (assetType === "video") {
      prompt = `Analyze this video advertisement in the context provided below.

${contextString}

Given this video ad, return the analysis in JSON format. Tags must be ≤ 3 words; explanations must be ≤ 12 words; use "N/A" if not applicable.

Return ONLY the JSON without any additional text or markdown formatting.`;

      schema = {
        type: "object",
        properties: {
          ad_type: { type: "string", enum: ["video"] },
          target_user_and_use_case: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          },
          core_product_functionality: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          },
          emotional_and_messaging_appeal: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          },
          visual_and_audio_style: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          }
        },
        required: ["ad_type", "target_user_and_use_case", "core_product_functionality", "emotional_and_messaging_appeal", "visual_and_audio_style"]
      };
    } else {
      prompt = `Analyze this static advertisement image in the context provided below.

${contextString}

Given this static ad, return the analysis in JSON format. Tags must be ≤ 3 words; explanations must be ≤ 12 words; use "N/A" if not applicable.

Return ONLY the JSON without any additional text or markdown formatting.`;

      schema = {
        type: "object",
        properties: {
          ad_type: { type: "string", enum: ["static"] },
          visual_theme_and_mood: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          },
          core_message_or_benefit_highlighted: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          },
          key_visual_elements: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          },
          content_structure: {
            type: "object",
            properties: {
              tag: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["tag", "explanation"]
          }
        },
        required: ["ad_type", "visual_theme_and_mood", "core_message_or_benefit_highlighted", "key_visual_elements", "content_structure"]
      };
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: assetBytes.toString("base64"),
                mimeType: mimeType,
              },
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    const rawJson = response.text || "";
    if (!rawJson) {
      throw new Error("Empty response from Gemini");
    }

    const analysis: CreativeAnalysis = JSON.parse(rawJson);
    return analysis;

  } catch (error) {
    console.error("Gemini analysis error:", error);
    throw new Error(`Failed to analyze creative: ${error}`);
  }
}

export async function cleanupAsset(assetPath: string): Promise<void> {
  try {
    if (fs.existsSync(assetPath)) {
      fs.unlinkSync(assetPath);
    }
  } catch (error) {
    console.error("Failed to cleanup asset:", error);
  }
}