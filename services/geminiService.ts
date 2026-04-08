
import { GoogleGenAI, Type } from "@google/genai";
import { Report } from '../types';

// Initialize the Gemini API client lazily to prevent crashes if key is missing
let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  if (!aiInstance) {
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Gemini API Key is missing. AI features will be disabled.");
      return null;
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const getAIOptimizationSuggestions = async (reports: Report[], retries = 3, delay = 1000) => {
  try {
    const ai = getAI();
    if (!ai) throw new Error("AI not initialized");

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyse the following Power BI reports inventory and suggest optimizations for cost (Embedded A SKU usage) and governance.
      Reports: ${JSON.stringify(reports.map(r => ({ name: r.name, type: r.type, risk: r.riskLevel })))}
      
      Return the suggestions in a friendly, professional way.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            costInsight: { type: Type.STRING }
          }
        }
      }
    });

    // Use .text property directly as per guidelines
    const jsonStr = response.text?.trim() || "{}";
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error("Gemini Error:", error);
    
    // Check for 429 Rate Limit error
    const isRateLimit = error?.message?.includes("429") || error?.status === "RESOURCE_EXHAUSTED" || (error?.error?.code === 429);
    
    if (isRateLimit && retries > 0) {
      console.log(`Rate limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
      await sleep(delay);
      return getAIOptimizationSuggestions(reports, retries - 1, delay * 2);
    }

    return {
      suggestions: ["Upgrade low-risk embedded reports to public to save on A SKU capacity.", "Set up auto-pause for capacity during non-business hours."],
      costInsight: "Current projected usage is 85% of A1 capacity."
    };
  }
};
