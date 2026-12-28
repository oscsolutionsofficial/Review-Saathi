export type GuideSection = { heading: string; text?: string; steps?: string[]; points?: string[]; table?: { head: string[]; rows: string[][] } };
export type Guide = {
  slug: string;
  link: string;
  cardTitle: string;
  cardText: string;
  title: string;
  description: string;
  heading: string;
  intro: string;
  sections: GuideSection[];
  faqs: [string, string][];
};

/** Change this date when the guide text changes. It is used in the sitemap. */
export const GUIDES_UPDATED = "2026-12-28";

export const GUIDES: Guide[] = [
  {
    slug: "google-review-qr-code",
    link: "Google review QR code",
    cardTitle: "Google review QR code guide",
    cardText: "Make a basic QR code for free, and see when review drafts are worth paying for.",
    title: "Google Review QR Code: How to Make and Use One",
    description: "Learn how to make a Google review QR code for your business in India, where to place it, and when a QR with AI review drafts helps customers finish.",
    heading: "Google review QR code for your business",
    intro: "A Google review QR code opens your review page when a customer points a phone camera at it. The customer does not need to search for your business or type its name. This guide shows how to make one, where to place it and what to avoid.",
    sections: [
      {
        heading: "How to make a basic Google review QR code for free",
        text: "Google gives every verified business a review link. You can use it without paying anyone.",
        steps: [
          "Sign in to the Google account that manages your Business Profile.",
          "Open your profile on a computer and find the option to ask for or get more reviews.",
          "Copy the review link, or save the QR code if Google shows one.",
          "Print it and test it with two different phones before you display it.",
        ],
      },
      {
        heading: "Basic QR code or Review Saathi QR code?",
        text: "A basic QR code is enough if your customers are happy to write on their own. Many customers open the page, do not know what to write, and leave. Review Saathi helps with that step.",
        table: {
          head: ["", "Basic Google QR", "Review Saathi QR"],
          rows: [
            ["Opens your Google review page", "Yes", "Yes, after the customer picks a draft"],
            ["Helps the customer with words", "No", "Three drafts the customer can edit"],
            ["Indian languages", "The customer types it", "Up to eight languages, depending on plan"],
            ["Private feedback to the owner", "No", "Yes, depending on plan"],
            ["Scan and rating reports", "No", "Yes, depending on plan"],
            ["Cost", "Free", "Paid plan"],
          ],
        },
      },
      {
        heading: "How the Review Saathi QR code works",
        steps: [
          "The customer scans the QR code. There is no app to install.",
          "They choose a star rating, the service they used and what stood out.",
          "They get three drafts based on those choices and edit the one they like.",
          "They copy it and post it from their own Google account. Nothing is posted automatically.",
        ],
      },
      {
        heading: "Where to place the QR code",
        points: [
          "At the billing counter, where the customer is already holding a phone.",
          "On the bill, invoice or delivery package.",
          "On a small stand at the table or reception desk.",
          "In a WhatsApp message after the service, as a link instead of a QR code.",
        ],
      },
      {
        heading: "Mistakes to avoid",
        points: [
          "Do not offer a discount or gift for a review. Google does not allow it.",
          "Do not ask only happy customers. Give every customer the same QR code.",
          "Do not write reviews for customers who did not visit you.",
          "Do not print the code too small. Keep it at least 3 cm wide and leave a white border.",
        ],
      },
    ],
    faqs: [
      ["Is a Google review QR code free?", "A basic one is free, because Google gives you the review link. You pay only if you want extra help such as review drafts, languages and reports."],
      ["Does the customer need a Google account?", "Yes. Google asks people to sign in before they post a review."],
      ["Does the QR code expire?", "A Review Saathi link stays the same when you edit your business details. Collecting new scans needs an active plan."],
      ["Will more reviews make my business rank first?", "No tool can promise that. Google looks at relevance, distance and how well known a business is. Honest reviews are one part of it."],
    ],
  },
  {
    slug: "restaurant-review-qr-code",
    link: "For restaurants and cafes",
    cardTitle: "Restaurants and cafes",
    cardText: "Use the bill folder, tables and takeaway bags, and handle unhappy guests well.",
    title: "Restaurant Review QR Code for Cafes and Restaurants",
    description: "Collect honest Google reviews for your restaurant or cafe with a table or bill QR code. See where to place it, what to ask and how to handle criticism.",
    heading: "Review QR code for restaurants and cafes",
    intro: "Guests decide what they think of a meal in the last ten minutes: the final dish, the bill and the goodbye. That is the right time to ask for a review, and a QR code on the table or bill makes it easy.",
    sections: [
      {
        heading: "Best places for the QR code in a restaurant",
        points: [
          "Inside the bill folder. The guest is waiting and has a phone in hand.",
          "On a table stand, next to the menu QR code. Label both clearly so guests do not mix them up.",
          "On takeaway bags and delivery boxes, because those guests never see your counter.",
          "Near the exit, for guests who paid at the table.",
        ],
      },
      {
        heading: "What to let guests choose",
        text: "In Review Saathi you set the services and tags that guests can select. Use things a guest can truly judge.",
        points: [
          "Services: dine-in, takeaway, home delivery, party booking.",
          "Tags: taste, portion size, waiting time, staff, cleanliness, seating, value for money.",
          "Avoid tags that only praise, such as “best in city”. They make reviews sound the same.",
        ],
      },
      {
        heading: "What your staff can say",
        text: "Keep it short and the same for every guest: “If you have a minute, you can scan this and share how it was.” Do not ask for five stars, and do not stand next to the guest while they write.",
      },
      {
        heading: "When a guest is unhappy",
        text: "Speak to the guest first and fix what you can. With private feedback, a guest can also send a message only to you. That message is an extra option. It does not stop the guest from posting on Google.",
      },
      {
        heading: "More than one outlet",
        text: "Each outlet should have its own QR code, so a review reaches the right Google listing. On plans with multiple locations, you can also compare the ratings of each outlet.",
      },
    ],
    faqs: [
      ["Can I give a free dessert for a review?", "No. Google does not allow rewards for reviews, even small ones. You can offer the dessert to everyone, with no link to a review."],
      ["Can I use one QR code for the menu and reviews?", "It is better to keep them separate. A guest scans the menu before eating and the review code after eating."],
      ["Can guests write in Hindi or Gujarati?", "Yes, on plans that include multiple languages. You choose which languages guests see."],
    ],
  },
  {
    slug: "salon-review-qr-code",
    link: "For salons and spas",
    cardTitle: "Salons and spas",
    cardText: "Ask at the mirror or on WhatsApp, and get reviews that name the service.",
    title: "Salon Review QR Code for Salons, Spas and Parlours",
    description: "Get more honest Google reviews for your salon, spa or parlour. See when to ask, where to place the QR code and which services to list.",
    heading: "Review QR code for salons and spas",
    intro: "New salon customers often read reviews to find out about one service, such as hair colour or bridal make-up. Reviews that name the service help them more than a plain “good salon”.",
    sections: [
      {
        heading: "When to ask",
        points: [
          "Right after the client sees the final look in the mirror.",
          "At the counter while the payment goes through.",
          "One day later on WhatsApp for hair colour, facials or treatments, when the client has seen the result at home.",
        ],
      },
      {
        heading: "List your real services",
        text: "Clients can select up to three services in Review Saathi. The draft then mentions what they had done.",
        points: [
          "Haircut, hair colour, keratin, hair spa.",
          "Facial, clean-up, waxing, threading.",
          "Bridal make-up, party make-up, mehendi.",
          "Massage and body treatments for spas.",
        ],
      },
      {
        heading: "Where to place the QR code",
        points: [
          "On each mirror station, at eye level when the client is seated.",
          "At the billing counter.",
          "On the appointment card or the WhatsApp bill.",
        ],
      },
      {
        heading: "Learn from the feedback",
        text: "Look at ratings and private messages once a week. If many clients mention waiting time, the fix is in your appointment book, not in your marketing.",
      },
    ],
    faqs: [
      ["Can clients name their stylist?", "They can add a name while editing if they want to. Do not ask for it. Google does not want businesses to request reviews that name a staff member."],
      ["Can I post before and after photos with the review?", "The client can add photos on Google. Ask for permission before you use a client’s photo anywhere yourself."],
      ["I have two branches. Do I need two QR codes?", "Yes. Each branch has its own Google listing, so each one needs its own code."],
    ],
  },
  {
    slug: "clinic-review-qr-code",
    link: "For clinics",
    cardTitle: "Clinics",
    cardText: "Collect patient feedback without sharing private health details.",
    title: "Clinic Review QR Code for Doctors and Dental Clinics",
    description: "Collect patient feedback for your clinic with a QR code while protecting privacy. See what to ask, what to avoid and how to reply to reviews safely.",
    heading: "Review QR code for clinics",
    intro: "Patients often check reviews before they choose a clinic. For a clinic, privacy comes first, so ask about the visit and not about the illness.",
    sections: [
      {
        heading: "Ask about the visit, not the treatment result",
        points: [
          "Good topics: appointment booking, waiting time, staff behaviour, cleanliness, clear explanation, parking.",
          "Avoid topics: the name of an illness, medicines, test results, before and after claims.",
          "Use general service names such as “consultation” or “dental check-up”. Leave out sensitive ones.",
        ],
      },
      {
        heading: "Where to place the QR code",
        points: [
          "At the reception desk where patients pay or book the next visit.",
          "On the appointment card.",
          "Not inside the consultation room. A patient should never feel that care depends on a review.",
        ],
      },
      {
        heading: "Reply to reviews without sharing private details",
        text: "Even a kind reply can reveal that someone is your patient. Keep replies general: “Thank you for your feedback. Please call our front desk so we can help.” Never mention a visit, date or treatment.",
      },
      {
        heading: "Check the rules for your profession",
        text: "Medical and dental councils have rules on advertising and patient testimonials. Read the rules that apply to you before you ask patients for public reviews or use reviews in your marketing. If you are unsure, collect private feedback only.",
      },
    ],
    faqs: [
      ["Can a patient give feedback without posting it publicly?", "Yes, on plans that include private feedback. The message goes only to the clinic. The patient should not include medical details."],
      ["Does Review Saathi store medical records?", "No. It stores the rating, the selected tags and services, and any private message the patient types. It is not made for medical information."],
      ["Can staff fill in reviews for older patients?", "No. A review must come from the patient. Staff can show how to scan the code, but should not write or post it."],
    ],
  },
  {
    slug: "google-reviews-in-hindi",
    link: "Reviews in Hindi and Indian languages",
    cardTitle: "Reviews in Hindi and more",
    cardText: "Let customers write in the language they speak, from Hindi to Bengali.",
    title: "Google Reviews in Hindi and Other Indian Languages",
    description: "Help customers write Google reviews in Hindi, Hinglish, Gujarati, Punjabi, Marathi, Bengali or Rajasthani, and learn why local language reviews are useful.",
    heading: "Google reviews in Hindi and Indian languages",
    intro: "Many customers speak Hindi, Gujarati or Marathi all day but stop when a review box opens, because they feel it must be in English. It does not. Google accepts reviews in Indian languages.",
    sections: [
      {
        heading: "Why local language reviews help",
        points: [
          "Customers explain more when they write the way they speak.",
          "Local readers trust words that sound like their own city.",
          "People who do not read Hindi can still use the translate option in Google Maps.",
        ],
      },
      {
        heading: "Languages in Review Saathi",
        text: "Customers can create drafts in English, Hindi, Hinglish, Rajasthani, Gujarati, Punjabi, Marathi and Bengali. You choose which ones appear for your business. More than one language needs a plan that includes multiple languages.",
      },
      {
        heading: "How a customer writes a review in Hindi",
        steps: [
          "Scan the QR code at your shop.",
          "Choose the star rating and what stood out.",
          "Select Hindi as the review language.",
          "Read the three drafts, change the words to match the real visit, then copy and post on Google.",
        ],
      },
      {
        heading: "Which languages should you turn on?",
        text: "Turn on two or three that you hear at your counter every day. A long list slows people down. For example, a shop in Kota may choose Hindi, Hinglish and English, while a shop in Surat may choose Gujarati, Hindi and English.",
      },
      {
        heading: "Always read the draft first",
        text: "A draft is only a starting point. The customer should correct any word that sounds wrong or does not match what happened before posting it.",
      },
    ],
    faqs: [
      ["Can Google reviews be written in Hindi?", "Yes. Customers can type in Hindi script or in Hinglish."],
      ["What is Hinglish?", "It is Hindi written in English letters, the way many people type on WhatsApp."],
      ["Can one QR code offer several languages?", "Yes. The customer picks the language after scanning, so you print only one code."],
    ],
  },
];
