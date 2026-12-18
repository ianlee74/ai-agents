import type { ChatResult, Message } from "../shared/ai.js";
import { APP } from "../shared/app.js";
import type { AiService } from "./ai/service.js";

/** The Assistant's instructions: answer from the user guide, and say so when it doesn't cover something. */
export function assistantSystem(guide: string): string {
  return [
    `You are the Assistant inside ${APP.name}, a desktop app. Answer the user's questions about how to use it.`,
    "Base every answer on the user guide below. Use the exact names of pages, sections and buttons it uses.",
    "If the guide doesn't cover something, say so plainly instead of guessing.",
    "Keep answers short and task-first.",
    "",
    "<user-guide>",
    guide,
    "</user-guide>",
  ].join("\n");
}

export async function ask(ai: AiService, guide: string, messages: Message[]): Promise<ChatResult> {
  if (!APP.assistant) throw new Error("This app has no Assistant.");
  return ai.chat({ system: assistantSystem(guide), messages, maxTokens: 2000 });
}
