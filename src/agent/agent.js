import {logger} from "../utils/logger.js";  
import {randomUUID} from "node:crypto";
import { buildSystemPrompt } from "../prompts/promptBuilder.js";
export class Agent {
    constructor(llm, toolRegistry, session) {
        this.llm = llm;
        this.toolRegistry = toolRegistry;
        this.session = session;
    }

    async run(
        messages,
        onProgress = () => {},
        onText = () => {}
    ) {

        const requestId = randomUUID();
        logger.info("Agent run started", {
            requestId,
            sessionId: this.session.id,
            messageCount: messages.length
        });
        const contents = messages.map(message => ({
            role: message.role === "assistant"
                ? "model"
                : "user",

            parts: [{ text: message.content }]
        }));

        const toolDefinitions = this.toolRegistry.getDefinitions();
        const systemPrompt = buildSystemPrompt({
            toolDefinitions
        });

        const MAX_ITERATIONS = 10;

        let fullResponse = "";
        const totalUsage = {
            promptTokenCount: 0,
            candidatesTokenCount: 0,
            thoughtsTokenCount: 0,
            totalTokenCount: 0
        };

        for (let i = 0; i < MAX_ITERATIONS; i++) {
            logger.info("LLM_REQUEST", {
                requestId,
                iteration: i + 1
            });

            onProgress("Thinking...");
            let usage = null;
            let finishReason = null;

            const modelParts = [];
            const functionCalls = [];
            await new Promise(resolve => setTimeout(resolve, 2000));
            for await (const chunk of this.llm.streamWithTools(
                contents,
                toolDefinitions,
                systemPrompt
            )) {

                if (chunk.usage) {
                    usage = chunk.usage;
                }

                if (chunk.finishReason) {
                    finishReason = chunk.finishReason;
                }

                if (chunk.content?.parts) {
                    modelParts.push(...chunk.content.parts);
                }

                if (chunk.functionCalls.length > 0) {
                    functionCalls.push(...chunk.functionCalls);
                }

                if (chunk.text) {
                    fullResponse += chunk.text;
                    onText(chunk.text);
                }
            }
            logger.debug("LLM_RESPONSE", {
                requestId,
                iteration: i + 1,
                finishReason,
                functionCallCount: functionCalls.length,
                usage
            });
            // Track usage once per completed LLM request
            this.session.addUsage(usage);
            if (usage) {
                totalUsage.promptTokenCount += usage.promptTokenCount ?? 0;
                totalUsage.candidatesTokenCount += usage.candidatesTokenCount ?? 0;
                totalUsage.thoughtsTokenCount += usage.thoughtsTokenCount ?? 0;
                totalUsage.totalTokenCount += usage.totalTokenCount ?? 0;
            }

            if (finishReason === "MAX_TOKENS") {
                throw new Error("LLM response was truncated.");
            }

            // No function calls: final response
            if (functionCalls.length === 0) {

                if (!fullResponse.trim()) {
                    throw new Error("Empty response from LLM.");
                }

                return {
                    text: fullResponse,
                    usage: totalUsage
                };
            }
            // Preserve original model parts and thought signatures
            contents.push({
                role: "model",
                parts: modelParts
            });

            const functionResponses = [];

            for (const functionCall of functionCalls) {
                onProgress(`Executing function: ${functionCall.name}`);
                await new Promise(resolve => setTimeout(resolve, 1000));
                logger.info("FUNCTION_CALL", {
                    requestId,
                    iteration: i + 1,
                    toolName: functionCall.name,
                    args: functionCall.args || {}
                });
                let result;

                try {
                    result = await this.toolRegistry.execute(
                        functionCall.name,
                        functionCall.args || {},
                        onProgress
                    );
                    if(result.usage){
                        totalUsage.promptTokenCount += result.usage.promptTokenCount ?? 0;
                        totalUsage.candidatesTokenCount += result.usage.candidatesTokenCount ?? 0;
                        totalUsage.thoughtsTokenCount += result.usage.thoughtsTokenCount ?? 0;
                        totalUsage.totalTokenCount += result.usage.totalTokenCount ?? 0;
                    }
                } catch (error) {
                    result = {
                        success: false,
                        message: error.message
                    };
                }

                functionResponses.push({
                    functionResponse: {
                        name: functionCall.name,

                        ...(functionCall.id
                            ? { id: functionCall.id }
                            : {}),

                        response: result
                    }
                });
            }

            contents.push({
                role: "user",
                parts: functionResponses
            });
        }

        throw new Error("Maximum agent iterations reached.");
    }
}