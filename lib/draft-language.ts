type LanguageRule = {
  /** What the AI is told about the language. */
  instruction: string;
  /** Shows the style. The AI is told not to copy its facts. */
  example: string;
  /** Confirms that a finished draft is really in this language. */
  matches: (text: string) => boolean;
};

// Share of the letters in a text that belong to one script.
function scriptShare(text: string, script: RegExp) {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  return letters ? (text.match(script)?.length ?? 0) / letters : 0;
}
// Number of different marker words in a text. \b does not work for Indian scripts.
function countWords(text: string, words: Set<string>) {
  const found = text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}]+/u).filter((word) => words.has(word));
  return new Set(found).size;
}
const wordSet = (list: string) => new Set(list.normalize("NFC").split(" "));

const DEVANAGARI = /\p{Script=Devanagari}/gu;
const HINGLISH = wordSet("hai hain tha thi the maine mera meri mere mujhe hum humne bahut bohot bahot ka ki ke ko se mein par aur raha rahi rahe laga lagi lage accha acha achha acchi achi achhi kaafi kafi kiya liya gaya yeh ye unka unki unke yahan phir zaroor zarur nahi nahin bhi sab wala hoon kuch abhi umeed agli jagah dobara");
const ENGLISH = wordSet("the was were is are and with my very for they of it this had have would");
const RAJASTHANI = wordSet("म्हैं म्हे म्हारो म्हारी म्हारा म्हनै म्हाने घणो घणी घणा चोखो चोखी चोखा सूं रो री रा रै नै कोनी आयो लाग्यो लागी रह्यो रैयो रैयी मिल्यो कीं पाछो इण वां अठै है अजे आस हुवैला म्हारौ घणौ चोखौ चोखे रौ आयौ लाग्यौ रह्यौ छै अर");
const RAJASTHANI_ONLY = wordSet("म्हैं म्हे म्हारो म्हारी म्हारा म्हनै म्हाने घणो घणी घणा चोखो चोखी चोखा सूं कोनी लाग्यो रह्यो रैयो रैयी मिल्यो पाछो इण अठै अजे हुवैला म्हारौ घणौ चोखौ रौ रो लाग्यौ रह्यौ छै");
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
const MARATHI = wordSet("आहे आहेत होता होती होते माझा माझी माझे मला मी आणि खूप नाही केली केला घेतली घेतला येथे इथे चांगला चांगली चांगले आवडले आवडली मध्ये पुन्हा नक्की");

const inScript = (script: RegExp) => (text: string) => scriptShare(text, script) >= 0.7;

const RULES: Record<string, LanguageRule> = {
  English: {
    instruction: "Simple, everyday Indian English with short sentences. No Hindi words.",
    example: "I visited last week and I am happy with the service. The place was clean.",
    matches: (text) => scriptShare(text, /\p{Script=Latin}/gu) >= 0.9 && countWords(text, HINGLISH) < 4,
  },
  Hinglish: {
    instruction: "Hinglish: Hindi sentences typed in English letters, the way people in India write on WhatsApp. Use Hindi grammar and Hindi verbs in every sentence. Common English words such as service or staff are fine. A full English sentence is wrong. Devanagari letters are wrong.",
    example: "Yahan ka experience kaafi accha raha. Mujhe unki service pasand aayi aur jagah bhi saaf thi.",
    matches: (text) => scriptShare(text, /\p{Script=Latin}/gu) >= 0.9 && countWords(text, HINGLISH) >= 3 && countWords(text, HINGLISH) > countWords(text, ENGLISH),
  },
  Hindi: {
    instruction: "Simple, spoken Hindi in Devanagari script.",
    example: "यहाँ का अनुभव अच्छा रहा। मुझे उनकी सेवा पसंद आई और जगह भी साफ थी।",
    matches: (text) => inScript(DEVANAGARI)(text) && countWords(text, RAJASTHANI_ONLY) < 2 && countWords(text, MARATHI) < 3,
  },
  Rajasthani: {
    instruction: "Rajasthani (Marwari) in Devanagari script. Use Rajasthani words such as म्हैं, म्हारो, म्हनै, घणो, चोखो, सूं, रो, री, कोनी. Standard Hindi is wrong. English letters are wrong, except in the business name.",
    example: "अठै म्हारो अनुभव घणो चोखो रह्यो। म्हनै वां री सेवा पसंद आई अर जगां भी साफ ही।",
    matches: (text) => inScript(DEVANAGARI)(text) && countWords(text, RAJASTHANI_ONLY) >= (wordCount(text) < 15 ? 1 : 2) && countWords(text, RAJASTHANI) >= 2,
  },
  Gujarati: {
    instruction: "Simple, spoken Gujarati in Gujarati script.",
    example: "અહીંનો અનુભવ સારો રહ્યો. મને તેમની સેવા ગમી અને જગ્યા પણ સાફ હતી.",
    matches: inScript(/\p{Script=Gujarati}/gu),
  },
  Punjabi: {
    instruction: "Simple, spoken Punjabi in Gurmukhi script.",
    example: "ਇੱਥੇ ਦਾ ਤਜਰਬਾ ਵਧੀਆ ਰਿਹਾ। ਮੈਨੂੰ ਉਨ੍ਹਾਂ ਦੀ ਸੇਵਾ ਪਸੰਦ ਆਈ ਅਤੇ ਜਗ੍ਹਾ ਵੀ ਸਾਫ਼ ਸੀ।",
    matches: inScript(/\p{Script=Gurmukhi}/gu),
  },
  Marathi: {
    instruction: "Simple, spoken Marathi in Devanagari script. Hindi is wrong.",
    example: "इथला अनुभव चांगला होता. मला त्यांची सेवा आवडली आणि जागाही स्वच्छ होती.",
    matches: (text) => inScript(DEVANAGARI)(text) && countWords(text, MARATHI) >= 2,
  },
  Bengali: {
    instruction: "Simple, spoken Bengali in Bengali script.",
    example: "এখানকার অভিজ্ঞতা ভালো ছিল। তাদের পরিষেবা আমার ভালো লেগেছে আর জায়গাটাও পরিষ্কার ছিল।",
    matches: inScript(/\p{Script=Bengali}/gu),
  },
};

export function languageRule(language: string) {
  return RULES[language] ?? RULES.English;
}

/**
 * Removes a label such as "Draft 1:", "Review 2 -", "रिव्यू 1:" or "1." from the
 * start of a draft. A label is at most two words followed by a number.
 */
export function stripDraftLabel(draft: string) {
  return draft
    .trim()
    .replace(/^[*_#"“\s]*(?:\p{L}[\p{L}\p{M}]*\s+){0,2}[#(]?\p{N}{1,2}\)?[*_\s]*(?:[:：)]|\.(?!\p{N})|[-–—](?=\s))[*_\s]*/u, "")
    .replace(/^["“]|["”]$/g, "")
    .trim();
}

type Closing = { gendered: RegExp; back: RegExp; advise: RegExp; returnText: string; adviseText: string };

// Hindi verbs show whether the speaker is a man or a woman. The customer's
// gender is unknown, so closing lines that reveal it are replaced.
const CLOSINGS: Record<string, Closing> = {
  Hinglish: {
    gendered: /\b\p{L}*(?:unga|ungi|oonga|oongi)\b|\b\p{L}+t[ai](?:\/\p{L}+t[ai])? (?:hoon|hun|hu)\b|\brah[ai](?:\/rah[ai])? (?:hoon|hun|hu)\b/iu,
    back: /\b(?:wapas|phir|dobara|aana|aane|aur bhi|future)\b/i,
    advise: /recommend|sala+h|suggest/i,
    returnText: "Yahan phir se zaroor aana hai.",
    adviseText: "Meri taraf se yahan aane ki salah hai.",
  },
  Hindi: {
    gendered: /[ूुऊउ][ंँ]?ग[ाी]|(?:त|रह)[ाी] ह(?:ूँ|ूं)/u,
    back: /फिर|वापस|दोबारा|आना|और भी/u,
    advise: /सलाह|सिफारिश|सिफ़ारिश|सुझा|recommend/iu,
    returnText: "यहाँ फिर से ज़रूर आना है।",
    adviseText: "मेरी तरफ से यहाँ आने की सलाह है।",
  },
};

/** Use only for happy customers: the replacements recommend the business. */
export function neutralClosing(draft: string, language: string) {
  const rule = CLOSINGS[language];
  if (!rule) return draft;
  const used = new Set<string>();
  return draft
    .split(/(?<=[.!?।])\s+/u)
    .flatMap((sentence) => {
      if (!rule.gendered.test(sentence)) return [sentence];
      const text = rule.advise.test(sentence) ? rule.adviseText : rule.back.test(sentence) ? rule.returnText : "";
      if (!text) return [sentence];
      if (used.has(text)) return [];
      used.add(text);
      return [text];
    })
    .join(" ");
}
