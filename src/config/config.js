import "dotenv/config";

export const config = {
    apiKey: process.env.API_KEY,
    model: process.env.MODEL,
    contextWindowSize: parseInt(process.env.CONTEXT_WINDOW_SIZE) || 5,
    generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 4000
    }
};