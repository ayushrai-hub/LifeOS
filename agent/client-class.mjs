/**
 * Privacy-preserving request classification for life.ayushrai.site.
 * Classifies agent vs human vs other from Accept + User-Agent only.
 * Never stores IP, cookies, or request bodies.
 */

import { BOT_UA, prefersMarkdown, prefersJson } from "./negotiate.mjs";

export const CLIENT_CLASSES = Object.freeze(["agent", "human", "other"]);

const AGENT_FAMILY = [
  [/GPTBot|ChatGPT-User|OAI-SearchBot/i, "openai"],
  [/ClaudeBot|Claude-User|anthropic-ai/i, "anthropic"],
  [/PerplexityBot|Perplexity-User/i, "perplexity"],
  [/Google-Extended/i, "google-extended"],
  [/Applebot-Extended/i, "apple-extended"],
  [/DeepSeekBot/i, "deepseek"],
  [/ora-agent|ora\.ai/i, "ora"],
  [/Bytespider/i, "bytedance"],
  [/CCBot|cohere-ai/i, "cohere"],
  [/meta-externalagent/i, "meta"],
  [/Diffbot|YouBot/i, "research"],
  [/life-ayushrai/i, "life-sdk"],
];

const SCRIPT_UA = /curl\/|wget\/|httpie|python-requests|Go-http-client|axios\/|node-fetch|undici/i;
const HUMAN_UA = /Mozilla\/5\.0.*(Chrome|Firefox|Safari|Edg|OPR|Brave|Mobile|iPhone|Android)/i;
const BOTISH = /bot|crawler|spider|slurp|archive\.org|preview|fetcher|monitor|uptime|pingdom|headless/i;

/**
 * @param {{ accept?: string, userAgent?: string, mode?: string, format?: string, path?: string }} input
 * @returns {{ class: 'agent'|'human'|'other', family: string, reasons: string[] }}
 */
export function classifyClient(input = {}) {
  const accept = String(input.accept || "");
  const ua = String(input.userAgent || "");
  const mode = String(input.mode || "");
  const format = String(input.format || "").toLowerCase();
  const path = String(input.path || "");
  const reasons = [];

  let family = "unknown";
  for (const [re, name] of AGENT_FAMILY) {
    if (re.test(ua)) {
      family = name;
      reasons.push(`ua:${name}`);
      break;
    }
  }

  if (mode === "agent") reasons.push("mode_agent");
  if (format === "md" || format === "markdown" || format === "json") reasons.push("format_hint");
  if (prefersMarkdown(accept)) reasons.push("accept_markdown");
  if (prefersJson(accept) && !/text\/html/i.test(accept)) reasons.push("accept_json");
  if (BOT_UA.test(ua)) reasons.push("known_ai_ua");
  if (/^\/(llms\.txt|llms-full\.txt|site\.md|site\.json|index\.md|openapi\.json|mcp\.json)/.test(path)) {
    reasons.push("agent_discovery_path");
  }

  const agentSignal =
    reasons.includes("mode_agent") ||
    reasons.includes("accept_markdown") ||
    reasons.includes("known_ai_ua") ||
    reasons.includes("agent_discovery_path") ||
    (family !== "unknown" && family !== "life-sdk");

  if (agentSignal) {
    if (family === "unknown") {
      if (reasons.includes("known_ai_ua")) family = "ai-bot";
      else if (reasons.includes("accept_markdown")) family = "markdown-client";
      else if (reasons.includes("mode_agent")) family = "agent-mode";
      else if (reasons.includes("agent_discovery_path")) family = "discovery";
    }
    return { class: "agent", family, reasons };
  }

  if (SCRIPT_UA.test(ua)) {
    return { class: "other", family: "script", reasons: [...reasons, "automation_client"] };
  }

  if (BOTISH.test(ua) && !HUMAN_UA.test(ua)) {
    return { class: "other", family: "crawler", reasons: [...reasons, "generic_bot"] };
  }

  if (!ua) {
    return { class: "other", family: "empty-ua", reasons: [...reasons, "missing_ua"] };
  }

  if (HUMAN_UA.test(ua) || /Mozilla\/5\.0/i.test(ua)) {
    return { class: "human", family: "browser", reasons: [...reasons, "browser_ua"] };
  }

  return { class: "other", family: "unclassified", reasons };
}
