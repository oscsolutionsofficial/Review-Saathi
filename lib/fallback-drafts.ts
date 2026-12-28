import type { ReviewLength } from "@/lib/validation";

export type DraftInput = { businessName: string; businessType: string; city: string; rating: number; tags: string[]; servicesUsed: string[]; language: string; length: ReviewLength };

// Used only when the AI service is unavailable or returns an unusable draft.
// {business}, {service} and {tags} are replaced with the customer's details.
// A sentence is skipped when the customer did not give the detail it needs.
type Tone = "good" | "mixed" | "low";
type TemplateSet = Record<Tone, [string[], string[], string[]]>;

const TEMPLATES: Record<string, TemplateSet> = {
  English: {
    good: [
      ["I had a very good experience with {business}.", "I visited for {service}.", "I really liked {tags}.", "Everything went smoothly.", "I would happily recommend them."],
      ["I am happy with {business}.", "I chose them for {service}.", "For me, the best part was {tags}.", "It was a comfortable experience.", "I would choose them again."],
      ["{business} gave me a good experience.", "I went there for {service}.", "I was pleased with {tags}.", "I am satisfied with my visit.", "I will come back again."],
    ],
    mixed: [
      ["My experience with {business} was okay.", "I visited for {service}.", "I liked {tags}.", "Some things can be better."],
      ["It was an average experience at {business}.", "I went there for {service}.", "The good part was {tags}.", "There is still room to improve."],
      ["{business} was fine overall.", "I chose them for {service}.", "I noticed {tags}.", "I hope my next visit is better."],
    ],
    low: [
      ["I was not satisfied with my experience at {business}.", "I visited for {service}.", "It did not meet my expectations.", "I hope they improve."],
      ["My visit to {business} was disappointing.", "I went there for {service}.", "I expected a better experience.", "They need to work on this."],
      ["I am not happy with my experience at {business}.", "I chose them for {service}.", "It could have been much better.", "I hope they take this feedback seriously."],
    ],
  },
  Hindi: {
    good: [
      ["{business} के साथ मेरा अनुभव बहुत अच्छा रहा।", "मैंने यह सेवा ली: {service}।", "मुझे खास तौर पर पसंद आया: {tags}।", "मेरी तरफ से दूसरों को भी इसकी सलाह है।"],
      ["{business} से मैं खुश हूँ।", "मैंने यह सेवा ली: {service}।", "सबसे अच्छी बात रही: {tags}।", "यहाँ फिर से ज़रूर आना होगा।"],
      ["{business} में अच्छा अनुभव मिला।", "मैंने यह सेवा ली: {service}।", "मुझे यह अच्छा लगा: {tags}।", "कुल मिलाकर मैं संतुष्ट हूँ।"],
    ],
    mixed: [
      ["{business} में मेरा अनुभव ठीक-ठाक रहा।", "मैंने यह सेवा ली: {service}।", "अच्छी बात रही: {tags}।", "कुछ चीज़ें और बेहतर हो सकती हैं।"],
      ["{business} का अनुभव सामान्य था।", "मैंने यह सेवा ली: {service}।", "मुझे यह ठीक लगा: {tags}।", "अभी सुधार की गुंजाइश है।"],
      ["कुल मिलाकर {business} ठीक है।", "मैंने यह सेवा ली: {service}।", "यह अच्छा लगा: {tags}।", "उम्मीद है अगली बार अनुभव और अच्छा होगा।"],
    ],
    low: [
      ["{business} में मेरा अनुभव अच्छा नहीं रहा।", "मैंने यह सेवा ली: {service}।", "यह मेरी उम्मीद के मुताबिक नहीं था।", "उम्मीद है वे सुधार करेंगे।"],
      ["{business} के अनुभव से मैं संतुष्ट नहीं हूँ।", "मैंने यह सेवा ली: {service}।", "मुझे इससे बेहतर की उम्मीद थी।", "इस पर ध्यान देने की ज़रूरत है।"],
      ["{business} से मुझे निराशा हुई।", "मैंने यह सेवा ली: {service}।", "अनुभव इससे काफी बेहतर हो सकता था।", "कृपया इस फीडबैक पर ध्यान दें।"],
    ],
  },
  Hinglish: {
    good: [
      ["{business} ke saath mera experience bahut accha raha.", "Maine yeh service li: {service}.", "Mujhe yeh khaas pasand aaya: {tags}.", "Meri taraf se dusron ko bhi yahan aane ki salah hai."],
      ["{business} se main khush hoon.", "Maine yeh service li: {service}.", "Sabse acchi baat rahi: {tags}.", "Yahan phir se zaroor aana hoga."],
      ["{business} mein accha experience mila.", "Maine yeh service li: {service}.", "Mujhe yeh accha laga: {tags}.", "Overall main satisfied hoon."],
    ],
    mixed: [
      ["{business} mein mera experience theek-thaak raha.", "Maine yeh service li: {service}.", "Acchi baat rahi: {tags}.", "Kuch cheezein aur behtar ho sakti hain."],
      ["{business} ka experience average tha.", "Maine yeh service li: {service}.", "Mujhe yeh theek laga: {tags}.", "Abhi improvement ki zaroorat hai."],
      ["Overall {business} theek hai.", "Maine yeh service li: {service}.", "Yeh accha laga: {tags}.", "Umeed hai agli baar experience aur accha hoga."],
    ],
    low: [
      ["{business} mein mera experience accha nahi raha.", "Maine yeh service li: {service}.", "Yeh meri umeed ke hisaab se nahi tha.", "Umeed hai woh improve karenge."],
      ["{business} ke experience se main satisfied nahi hoon.", "Maine yeh service li: {service}.", "Mujhe isse behtar ki umeed thi.", "Is par dhyan dene ki zaroorat hai."],
      ["{business} se mujhe nirasha hui.", "Maine yeh service li: {service}.", "Experience isse kaafi behtar ho sakta tha.", "Please is feedback par dhyan dein."],
    ],
  },
  Rajasthani: {
    good: [
      ["{business} रै साथै म्हारो अनुभव घणो चोखो रह्यो।", "म्हैं आ सेवा ली: {service}।", "म्हनै खास पसंद आयो: {tags}।", "म्हारी तरफ सूं दूजा नै भी आ सलाह है।"],
      ["{business} सूं म्हैं राजी हूं।", "म्हैं आ सेवा ली: {service}।", "सगळां सूं चोखी बात रैयी: {tags}।", "अठै पाछो जरूर आवणो है।"],
      ["{business} में चोखो अनुभव मिल्यो।", "म्हैं आ सेवा ली: {service}।", "म्हनै ओ चोखो लाग्यो: {tags}।", "म्हैं संतुष्ट हूं।"],
    ],
    mixed: [
      ["{business} में म्हारो अनुभव ठीक-ठाक रह्यो।", "म्हैं आ सेवा ली: {service}।", "चोखी बात रैयी: {tags}।", "कीं चीजां और चोखी हो सकै है।"],
      ["{business} रो अनुभव सामान्य हो।", "म्हैं आ सेवा ली: {service}।", "म्हनै ओ ठीक लाग्यो: {tags}।", "अजे सुधार री जरूरत है।"],
      ["{business} ठीक है।", "म्हैं आ सेवा ली: {service}।", "ओ चोखो लाग्यो: {tags}।", "आस है अगली बार अनुभव और चोखो हुवैला।"],
    ],
    low: [
      ["{business} में म्हारो अनुभव चोखो कोनी रह्यो।", "म्हैं आ सेवा ली: {service}।", "ओ म्हारी उम्मीद मुजब कोनी हो।", "आस है वै सुधार करैला।"],
      ["{business} रै अनुभव सूं म्हैं संतुष्ट कोनी।", "म्हैं आ सेवा ली: {service}।", "म्हनै इण सूं चोखै री उम्मीद ही।", "इण माथै ध्यान देवण री जरूरत है।"],
      ["{business} सूं म्हैं राजी कोनी।", "म्हैं आ सेवा ली: {service}।", "अनुभव इण सूं घणो चोखो हो सकतो हो।", "इण फीडबैक माथै ध्यान देवो।"],
    ],
  },
  Gujarati: {
    good: [
      ["{business} સાથે મારો અનુભવ ખૂબ સારો રહ્યો.", "મેં આ સેવા લીધી: {service}.", "મને ખાસ ગમ્યું: {tags}.", "હું બીજાને પણ ભલામણ કરીશ."],
      ["{business}થી હું ખુશ છું.", "મેં આ સેવા લીધી: {service}.", "સૌથી સારી વાત રહી: {tags}.", "હું ફરી જરૂર આવીશ."],
      ["{business}માં સારો અનુભવ મળ્યો.", "મેં આ સેવા લીધી: {service}.", "મને આ સારું લાગ્યું: {tags}.", "એકંદરે હું સંતુષ્ટ છું."],
    ],
    mixed: [
      ["{business}માં મારો અનુભવ ઠીક રહ્યો.", "મેં આ સેવા લીધી: {service}.", "સારી વાત રહી: {tags}.", "કેટલીક બાબતો વધુ સારી થઈ શકે છે."],
      ["{business}નો અનુભવ સામાન્ય હતો.", "મેં આ સેવા લીધી: {service}.", "મને આ ઠીક લાગ્યું: {tags}.", "હજી સુધારાની જરૂર છે."],
      ["એકંદરે {business} ઠીક છે.", "મેં આ સેવા લીધી: {service}.", "આ સારું લાગ્યું: {tags}.", "આશા છે કે આગલી વખતે અનુભવ વધુ સારો હશે."],
    ],
    low: [
      ["{business}માં મારો અનુભવ સારો ન રહ્યો.", "મેં આ સેવા લીધી: {service}.", "તે મારી અપેક્ષા મુજબ નહોતું.", "આશા છે કે તેઓ સુધારો કરશે."],
      ["{business}ના અનુભવથી હું સંતુષ્ટ નથી.", "મેં આ સેવા લીધી: {service}.", "મને આનાથી સારાની અપેક્ષા હતી.", "આના પર ધ્યાન આપવાની જરૂર છે."],
      ["{business}થી મને નિરાશા થઈ.", "મેં આ સેવા લીધી: {service}.", "અનુભવ ઘણો સારો થઈ શક્યો હોત.", "કૃપા કરીને આ ફીડબેક પર ધ્યાન આપો."],
    ],
  },
  Punjabi: {
    good: [
      ["{business} ਨਾਲ ਮੇਰਾ ਤਜਰਬਾ ਬਹੁਤ ਵਧੀਆ ਰਿਹਾ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਮੈਨੂੰ ਖਾਸ ਪਸੰਦ ਆਇਆ: {tags}।", "ਮੇਰੇ ਵੱਲੋਂ ਹੋਰਾਂ ਨੂੰ ਵੀ ਇੱਥੇ ਆਉਣ ਦੀ ਸਲਾਹ ਹੈ।"],
      ["{business} ਤੋਂ ਮੈਂ ਖੁਸ਼ ਹਾਂ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਸਭ ਤੋਂ ਵਧੀਆ ਗੱਲ ਰਹੀ: {tags}।", "ਇੱਥੇ ਦੁਬਾਰਾ ਜ਼ਰੂਰ ਆਉਣਾ ਹੋਵੇਗਾ।"],
      ["{business} ਵਿੱਚ ਚੰਗਾ ਤਜਰਬਾ ਮਿਲਿਆ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਮੈਨੂੰ ਇਹ ਚੰਗਾ ਲੱਗਿਆ: {tags}।", "ਕੁੱਲ ਮਿਲਾ ਕੇ ਮੈਂ ਸੰਤੁਸ਼ਟ ਹਾਂ।"],
    ],
    mixed: [
      ["{business} ਵਿੱਚ ਮੇਰਾ ਤਜਰਬਾ ਠੀਕ-ਠਾਕ ਰਿਹਾ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਚੰਗੀ ਗੱਲ ਰਹੀ: {tags}।", "ਕੁਝ ਚੀਜ਼ਾਂ ਹੋਰ ਬਿਹਤਰ ਹੋ ਸਕਦੀਆਂ ਹਨ।"],
      ["{business} ਦਾ ਤਜਰਬਾ ਆਮ ਸੀ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਮੈਨੂੰ ਇਹ ਠੀਕ ਲੱਗਿਆ: {tags}।", "ਅਜੇ ਸੁਧਾਰ ਦੀ ਲੋੜ ਹੈ।"],
      ["ਕੁੱਲ ਮਿਲਾ ਕੇ {business} ਠੀਕ ਹੈ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਇਹ ਚੰਗਾ ਲੱਗਿਆ: {tags}।", "ਉਮੀਦ ਹੈ ਅਗਲੀ ਵਾਰ ਤਜਰਬਾ ਹੋਰ ਵਧੀਆ ਹੋਵੇਗਾ।"],
    ],
    low: [
      ["{business} ਵਿੱਚ ਮੇਰਾ ਤਜਰਬਾ ਚੰਗਾ ਨਹੀਂ ਰਿਹਾ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਇਹ ਮੇਰੀ ਉਮੀਦ ਮੁਤਾਬਕ ਨਹੀਂ ਸੀ।", "ਉਮੀਦ ਹੈ ਉਹ ਸੁਧਾਰ ਕਰਨਗੇ।"],
      ["{business} ਦੇ ਤਜਰਬੇ ਤੋਂ ਮੈਂ ਸੰਤੁਸ਼ਟ ਨਹੀਂ ਹਾਂ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਮੈਨੂੰ ਇਸ ਤੋਂ ਬਿਹਤਰ ਦੀ ਉਮੀਦ ਸੀ।", "ਇਸ ਵੱਲ ਧਿਆਨ ਦੇਣ ਦੀ ਲੋੜ ਹੈ।"],
      ["{business} ਤੋਂ ਮੈਨੂੰ ਨਿਰਾਸ਼ਾ ਹੋਈ।", "ਮੈਂ ਇਹ ਸੇਵਾ ਲਈ: {service}।", "ਤਜਰਬਾ ਇਸ ਤੋਂ ਕਾਫ਼ੀ ਵਧੀਆ ਹੋ ਸਕਦਾ ਸੀ।", "ਕਿਰਪਾ ਕਰਕੇ ਇਸ ਫੀਡਬੈਕ ਵੱਲ ਧਿਆਨ ਦਿਓ।"],
    ],
  },
  Marathi: {
    good: [
      ["{business} सोबत माझा अनुभव खूप चांगला होता.", "मी ही सेवा घेतली: {service}.", "मला विशेष आवडले: {tags}.", "मी इतरांनाही याची शिफारस करेन."],
      ["{business} बद्दल मी आनंदी आहे.", "मी ही सेवा घेतली: {service}.", "सर्वात चांगली गोष्ट: {tags}.", "मी पुन्हा नक्की येईन."],
      ["{business} मध्ये चांगला अनुभव मिळाला.", "मी ही सेवा घेतली: {service}.", "मला हे आवडले: {tags}.", "एकूणच मी समाधानी आहे."],
    ],
    mixed: [
      ["{business} मधील माझा अनुभव ठीक होता.", "मी ही सेवा घेतली: {service}.", "चांगली गोष्ट: {tags}.", "काही गोष्टी अजून चांगल्या होऊ शकतात."],
      ["{business} चा अनुभव साधारण होता.", "मी ही सेवा घेतली: {service}.", "मला हे ठीक वाटले: {tags}.", "अजून सुधारणेची गरज आहे."],
      ["एकूणच {business} ठीक आहे.", "मी ही सेवा घेतली: {service}.", "हे चांगले वाटले: {tags}.", "पुढच्या वेळी अनुभव अधिक चांगला असेल अशी आशा आहे."],
    ],
    low: [
      ["{business} मधील माझा अनुभव चांगला नव्हता.", "मी ही सेवा घेतली: {service}.", "ते माझ्या अपेक्षेप्रमाणे नव्हते.", "ते सुधारणा करतील अशी आशा आहे."],
      ["{business} च्या अनुभवाने मी समाधानी नाही.", "मी ही सेवा घेतली: {service}.", "मला यापेक्षा चांगल्याची अपेक्षा होती.", "याकडे लक्ष देण्याची गरज आहे."],
      ["{business} मुळे माझी निराशा झाली.", "मी ही सेवा घेतली: {service}.", "अनुभव खूप चांगला होऊ शकला असता.", "कृपया या अभिप्रायाकडे लक्ष द्या."],
    ],
  },
  Bengali: {
    good: [
      ["{business}-এর সঙ্গে আমার অভিজ্ঞতা খুব ভালো ছিল।", "আমি এই পরিষেবা নিয়েছি: {service}।", "আমার বিশেষ ভালো লেগেছে: {tags}।", "আমি অন্যদেরও সুপারিশ করব।"],
      ["{business} নিয়ে আমি খুশি।", "আমি এই পরিষেবা নিয়েছি: {service}।", "সবচেয়ে ভালো দিক ছিল: {tags}।", "আমি আবার অবশ্যই আসব।"],
      ["{business}-এ ভালো অভিজ্ঞতা হয়েছে।", "আমি এই পরিষেবা নিয়েছি: {service}।", "আমার এটা ভালো লেগেছে: {tags}।", "সব মিলিয়ে আমি সন্তুষ্ট।"],
    ],
    mixed: [
      ["{business}-এ আমার অভিজ্ঞতা মোটামুটি ছিল।", "আমি এই পরিষেবা নিয়েছি: {service}।", "ভালো দিক ছিল: {tags}।", "কিছু বিষয় আরও ভালো হতে পারে।"],
      ["{business}-এর অভিজ্ঞতা সাধারণ ছিল।", "আমি এই পরিষেবা নিয়েছি: {service}।", "আমার এটা ঠিক লেগেছে: {tags}।", "এখনও উন্নতির দরকার আছে।"],
      ["সব মিলিয়ে {business} ঠিক আছে।", "আমি এই পরিষেবা নিয়েছি: {service}।", "এটা ভালো লেগেছে: {tags}।", "আশা করি পরের বার অভিজ্ঞতা আরও ভালো হবে।"],
    ],
    low: [
      ["{business}-এ আমার অভিজ্ঞতা ভালো ছিল না।", "আমি এই পরিষেবা নিয়েছি: {service}।", "এটা আমার প্রত্যাশা মতো ছিল না।", "আশা করি তারা উন্নতি করবে।"],
      ["{business}-এর অভিজ্ঞতায় আমি সন্তুষ্ট নই।", "আমি এই পরিষেবা নিয়েছি: {service}।", "আমি এর চেয়ে ভালো আশা করেছিলাম।", "এদিকে নজর দেওয়া দরকার।"],
      ["{business} আমাকে হতাশ করেছে।", "আমি এই পরিষেবা নিয়েছি: {service}।", "অভিজ্ঞতা আরও অনেক ভালো হতে পারত।", "অনুগ্রহ করে এই মতামতের দিকে নজর দিন।"],
    ],
  },
};

export function fallbackDrafts(input: DraftInput) {
  const tone: Tone = input.rating >= 4 ? "good" : input.rating === 3 ? "mixed" : "low";
  const templates = (TEMPLATES[input.language] ?? TEMPLATES.English)[tone];
  const details: Record<string, string> = {
    business: input.businessName,
    service: input.servicesUsed.join(", "),
    tags: input.tags.slice(0, 3).map((tag) => (input.language === "English" ? tag.toLowerCase() : tag)).join(", "),
  };
  const limit = input.length === "short" ? 2 : input.length === "standard" ? 4 : 5;
  return templates.map((sentences) => {
    const usable = sentences.filter((sentence) => (sentence.match(/\{(\w+)\}/g) ?? []).every((key) => details[key.slice(1, -1)]));
    // A short draft keeps the opening and the most specific detail.
    const chosen = limit === 2 && usable.length > 2
      ? [usable[0], usable.find((sentence) => sentence.includes("{tags}")) ?? usable[1]]
      : usable.slice(0, limit);
    return chosen.map((sentence) => sentence.replace(/\{(\w+)\}/g, (_, key: string) => details[key])).join(" ");
  });
}
