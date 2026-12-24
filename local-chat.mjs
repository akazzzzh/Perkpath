import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const modelPath = fileURLToPath(new URL("./models/chat.gguf", import.meta.url));
export const canChat =
  existsSync(modelPath) && process.env.LOCAL_CHAT !== "off";
let engine,
  busy = false;
async function load() {
  const { getLlama, LlamaCompletion } = await import("node-llama-cpp");
  const llama = await getLlama({ gpu: false, build: "never" });
  const model = await llama.loadModel({ modelPath });
  const context = await model.createContext({ contextSize: 2048, threads: 2 });
  const sequence = context.getSequence();
  const completion = new LlamaCompletion({ contextSequence: sequence });
  return { model, sequence, completion };
}
export async function reply({ question, history, language }) {
  if (!canChat || busy || typeof question !== "string") return "";
  busy = true;
  try {
    const { model, sequence, completion } = await (engine ??= load());
    const clean = (x) =>
      String(x)
        .replace(/[<>]/g, "")
        .replace(/(?:\d[ -]*){6,}|\S+@\S+/g, "[removed]")
        .slice(0, 450);
    const style =
      language === "ta"
        ? "everyday Tamil in Tamil script"
        : language === "tl"
          ? "Tanglish (conversational Tamil in Latin letters mixed with English)"
          : "natural conversational English";
    const system =
      "You are Perkpath, a friendly chat assistant. Listen and respond directly to the user's last message in " +
      style +
      ". Be specific, in at most 20 words. Never end with a generic offer of help. Keep small talk casual. Respect refusals. Do not bring up shopping, banks, offers or cards. Do not claim personal experiences or live information. Never give financial advice, ask for private details or make up facts. No markdown or emoji.";
    const line = (role, text) =>
      "<|im_start|>" + role + "\n" + text + "<|im_end|>\n";
    let prompt = line("system", system);
    for (const item of Array.isArray(history) ? history.slice(-3) : []) {
      if (typeof item?.q === "string" && typeof item.text === "string")
        prompt +=
          line("user", clean(item.q).slice(0, 140)) +
          line("assistant", clean(item.text).slice(0, 180));
    }
    prompt +=
      line("user", clean(question) + " /no_think") +
      "<|im_start|>assistant\n<think>\n\n</think>\n\n";
    const tokens = model.tokenize(prompt, true);
    if (tokens.length > 1900) return "";
    try {
      const result = await completion.generateCompletion(tokens, {
        temperature: 0.55,
        topP: 0.9,
        topK: 30,
        maxTokens: 90,
        customStopTriggers: ["<|im_end|>", "<|im_start|>", "\nUser:"],
        signal: AbortSignal.timeout(29000),
      });
      const text = result.trim();
      if (
        !text ||
        /<[|/]|https?:|\b(?:CVV|OTP|PIN|cashback)\b|₹|\d+%/i.test(text)
      )
        return "";
      return text.length > 300
        ? text
            .slice(0, 300)
            .replace(/[^.!?]*$/, "")
            .trim()
        : text;
    } finally {
      await sequence.clearHistory();
    }
  } finally {
    busy = false;
  }
}
