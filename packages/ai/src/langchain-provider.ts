import type { z } from "zod";
import type {
  AIProvider,
  GenerateTextInput,
  GenerateTextOutput,
} from "./types";
import { AIProviderError, withTimeout } from "./utils";

// LangChain provider that prefers Google Gemini / Vertex AI LLM classes.
// It dynamically attempts to load known LangChain Gemini/Vertex LLMs so
// you can keep using your `GEMINI_API_KEY` and model name.
export class LangChainProvider implements AIProvider {
  constructor(
    private readonly config: { apiKey: string; model: string; temperature?: number },
  ) {}

  private resolveLLM(): any {
    // Try common LangChain Gemini/Vertex adapter paths in order
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const tryRequire = (path: string) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require(path);
        // Return first exported class we can find
        for (const key of Object.keys(mod)) {
          if (typeof mod[key] === "function") return mod[key];
        }
        return undefined;
      } catch (e) {
        return undefined;
      }
    };

    return (
      tryRequire("langchain/llms/googlegemini") ||
      tryRequire("langchain/llms/googlevertexai") ||
      tryRequire("langchain").GoogleGemini ||
      tryRequire("langchain").VertexAI ||
      undefined
    );
  }

  async generateText<TParsed = string>(input: GenerateTextInput): Promise<GenerateTextOutput<TParsed>> {
    const LLMClass = this.resolveLLM();
    if (!LLMClass) {
      throw new AIProviderError(
        "LangChain Gemini/Vertex LLM not found. Install `langchain` and the Google VertexAI/Gemini dependencies.",
      );
    }

    const llmOptions: any = {
      apiKey: this.config.apiKey,
      modelName: this.config.model,
      temperature: input.temperature ?? this.config.temperature ?? 0.2,
    };

    // Some LangChain adapters expect different option names — be permissive
    if (LLMClass.name && /Vertex|Gemini/i.test(LLMClass.name)) {
      // instantiate
    }

    const llm = new LLMClass(llmOptions);
    const timeoutMs = input.timeoutMs ?? 60_000;

    try {
      // Many LangChain LLMs expose `call` or `generate`; prefer call
      const callOrGenerate = llm.call ? llm.call.bind(llm) : llm.generate?.bind(llm);
      if (!callOrGenerate) throw new Error("LLM does not expose call/generate");

      const raw = await withTimeout(callOrGenerate(input.prompt), timeoutMs, `LangChain request timed out after ${timeoutMs}ms`);
      const rawText = String(raw || "").trim();
      return {
        rawText,
        model: this.config.model,
      } as GenerateTextOutput<TParsed>;
    } catch (err) {
      throw new AIProviderError("LangChain Gemini provider request failed", err);
    }
  }
}

