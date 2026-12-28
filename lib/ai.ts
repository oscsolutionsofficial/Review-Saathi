import OpenAI from "openai";
import { languageRule, neutralClosing, stripDraftLabel } from "@/lib/draft-language";
import { fallbackDrafts, type DraftInput } from "@/lib/fallback-drafts";

const DRAFT_COUNT = 3;
// The AI model wrote broken or wrong sentences in the other languages when it was
// tested, so those use the ready-made templates.
const AI_LANGUAGES = new Set(["English", "Hinglish", "Hindi"]);
const FIRST_TIMEOUT_MS = 15_000;
const RETRY_TIMEOUT_MS = 10_000;
// A second request is made only while the customer has not waited long.
const RETRY_WITHIN_MS = 9_000;

// The AI writes this mark and the real name is filled in afterwards, so the name
// is never misspelled or translated.
const NAME_SLOT = "[BUSINESS]";

const DRAFT_FORMAT = {
  type: "json_schema" as const,
  name: "review_drafts",
  strict: true,
  schema: {
    type: "object",
    properties: { drafts: { type: "array", items: { type: "string" }, description: `Exactly ${DRAFT_COUNT} review texts without titles, labels or numbers.` } },
    required: ["drafts"],
    additionalProperties: false,
  },
};

// A review is public, so a draft must not reveal why someone needed care.
// Patients can still add it themselves while editing.
const HEALTH_BUSINESS = /clinic|hospital|physio|dental|dentist|doctor|\bdr\b|medical|health|patholog|diagnos|ayurved|homoeo|homeo|therap|nursing|ivf|skin care|क्लिनिक|अस्पताल/i;

function isHealthBusiness(input: Pick<DraftInput, "businessName" | "businessType">) {
  return HEALTH_BUSINESS.test(`${input.businessType} ${input.businessName}`);
}

function buildPrompt(input: DraftInput) {
  const rule = languageRule(input.language);
  const length = input.length === "short" ? "2 short sentences" : input.length === "detailed" ? "5 or 6 sentences" : "3 or 4 sentences";
  const tone = input.rating >= 4
    ? "The customer is happy. Be positive and thankful in plain words. Do not add complaints."
    : input.rating === 3
      ? "The customer found it average. Be balanced and neutral."
      : "The customer is unhappy. Say so honestly and politely. Do not praise.";
  const instructions = `You help a real customer in India write their own Google review. Write ${DRAFT_COUNT} different drafts that the customer will check and edit.

LANGUAGE (most important): ${rule.instruction}
Write every sentence of every draft in this language. Translate the service names and details into it naturally. Where the business name belongs, write ${NAME_SLOT} exactly like that.
Style example only, never copy its facts: ${rule.example}

FACTS: Use only the details listed by the customer. A listed service means only that the customer used it. Do not add anything about price, speed, timing, results, staff behaviour, taste, cleanliness or how they ordered unless it is listed. Never name a person. When little is listed, fill the length with how the customer feels about the visit, not with new facts.
${isHealthBusiness(input) ? "PRIVACY: This is a health business. Never name or hint at an illness, pain, body part, treatment, medicine or result. Write only about the visit.\n" : ""}TONE: ${tone} No advertising words and no exaggeration.
SPEAKER: Write in first person. You do not know if the customer is a man or a woman, so avoid verb forms that show gender, such as करूंगा, करूंगी, karunga or karungi. Say it another way, such as "मेरी तरफ से सलाह है".
FORMAT: Each draft has ${length}. Start each draft differently. Never write a title, label, number, emoji, or words like "Draft 1" or "Review 1".`;
  const details = [
    `Business type: ${input.businessType}`,
    input.city && `City: ${input.city}`,
    `Rating: ${input.rating} out of 5`,
    `Services used: ${input.servicesUsed.join(", ") || "not given"}`,
    `${input.rating >= 4 ? "What the customer liked" : input.rating === 3 ? "What the customer noticed" : "What went wrong for the customer"}: ${input.tags.join(", ") || "not given"}`,
    `Language: ${input.language}`,
  ].filter(Boolean).join("\n");
  return { instructions, details };
}

/** Cleans the AI answer and keeps only drafts that are safe to show. */
function usableDrafts(output: string, input: DraftInput) {
  const rule = languageRule(input.language);
  const parsed = JSON.parse(output) as { drafts?: unknown };
  if (!Array.isArray(parsed.drafts)) return [];
  const names = [input.businessName, ...input.tags, ...input.servicesUsed].filter(Boolean);
  const drafts = parsed.drafts.map((item) => {
    const draft = stripDraftLabel(String(item)).replaceAll(NAME_SLOT, input.businessName);
    return input.rating >= 4 ? neutralClosing(draft, input.language) : draft;
  }).filter((draft) => {
    // Names may be in English inside any language, so they do not count.
    const ownWords = names.reduce((text, name) => text.replaceAll(name, " "), draft);
    return draft.length > 0 && !/[[\]{}]/.test(draft) && rule.matches(ownWords) && matchesRatingTone(draft, input);
  });
  return Array.from(new Set(drafts));
}

export async function createReviewDrafts(request: DraftInput, allowAi = true) {
  const input = isHealthBusiness(request) ? { ...request, servicesUsed: [] } : request;
  if (!allowAi || !process.env.OPENAI_API_KEY || !AI_LANGUAGES.has(input.language)) return fallbackDrafts(input);
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 0 });
  const { instructions, details } = buildPrompt(input);
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const startedAt = Date.now();
  let drafts: string[] = [];
  for (let attempt = 0; attempt < 2 && drafts.length < DRAFT_COUNT; attempt += 1) {
    if (attempt > 0 && Date.now() - startedAt > RETRY_WITHIN_MS) break;
    try {
      const response = await client.responses.create({
        model,
        instructions,
        input: attempt === 0 ? details : `${details}\n\nAn earlier answer was rejected because some drafts were not fully in ${input.language}. Check the language of every sentence.`,
        text: { format: DRAFT_FORMAT },
        // Lower than the default, so it invents less. Newer models reject this setting.
        ...(model.startsWith("gpt-4") ? { temperature: 0.7 } : {}),
        max_output_tokens: input.length === "detailed" ? 2400 : input.length === "standard" ? 1600 : 1000,
      }, { timeout: attempt === 0 ? FIRST_TIMEOUT_MS : RETRY_TIMEOUT_MS });
      drafts = Array.from(new Set([...drafts, ...usableDrafts(response.output_text || "", input)]));
    } catch (error) {
      console.error("AI draft generation failed.", error instanceof Error ? error.message : error);
      if (!(error instanceof SyntaxError)) break;
    }
  }
  if (drafts.length < DRAFT_COUNT) console.warn(`AI gave ${drafts.length} usable ${input.language} drafts; filling the rest from templates.`);
  return [...drafts, ...fallbackDrafts(input)].slice(0, DRAFT_COUNT);
}

const NEGATIVE_WORDS = /\b(?:bad|poor|poorly|worst|disappoint(?:ed|ing|ment)?|complaints?|problems?|issues?|rude|dirty|avoid|unsatisfactory|dissatisfied|never again|not (?:satisfied|happy|good|recommend)|bekaar|bekar|kharab|ganda|gande|nirash)\b/i;
const NEGATIVE_HINDI = /खराब|ख़राब|बुरा|निराश|समस्या|बकवास/;
// "No problem", "without any issue" and "koi problem nahi" are praise.
const POSITIVE_NEGATIONS = [
  /\b(?:no|not a single|without(?: any| a single)?|zero|never(?: had| faced)?(?: any| a)?|(?:did not|didn't) (?:have|face) any|bina kisi)\s+(?:\w+\s+)?(?:problems?|issues?|complaints?)\b/gi,
  /\bkoi (?:bhi )?(?:problem|issue|complaint|dikkat)\s+(?:nahi|nahin)\b/gi,
  /(?:कोई (?:भी )?समस्या नहीं|बिना किसी समस्या)/g,
];

/** Rejects a negative draft for a 4 or 5 star rating. */
function matchesRatingTone(draft: string, input: Pick<DraftInput, "rating" | "businessName" | "tags" | "servicesUsed">) {
  if (input.rating < 4) return true;
  // Names and options chosen by the customer are not the draft's own opinion.
  let text = [input.businessName, ...input.tags, ...input.servicesUsed]
    .filter(Boolean)
    .reduce((value, phrase) => value.replaceAll(phrase.toLowerCase(), " "), draft.toLowerCase());
  for (const pattern of POSITIVE_NEGATIONS) text = text.replace(pattern, " ");
  return !NEGATIVE_WORDS.test(text) && !NEGATIVE_HINDI.test(text);
}
