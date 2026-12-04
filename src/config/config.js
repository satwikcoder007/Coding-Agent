import "dotenv/config";

export const config = {
    apiKey: process.env.API_KEY,
    model: process.env.MODEL,
    generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2048
    }
};