import type {
  Complaint,
  ComplaintCategory,
  ComplaintSeverity,
  UserRole,
} from "@/types/college";

export interface AIAnalysisResult {
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  targetAuthority: UserRole;
  targetAuthorityLabel: string;
  suggestedTitle: string;
  confidence: number;
  matchedKeywords: string[];
  reasoning: string;
}

const STOPWORDS = new Set([
  "the",
  "is",
  "in",
  "on",
  "at",
  "a",
  "an",
  "and",
  "or",
  "to",
  "of",
  "for",
  "are",
  "was",
  "were",
  "not",
  "this",
  "that",
  "it",
  "with",
  "from",
  "has",
  "have",
  "been",
  "being",
  "very",
  "too",
  "again",
  "please",
  "still",
  "our",
  "my",
  "we",
  "they",
  "there",
  "here",
  "about",
]);

const CATEGORY_KEYWORDS: Record<ComplaintCategory, string[]> = {
  "Academic/Faculty": [
    "lecture",
    "lectures",
    "faculty",
    "teacher",
    "professor",
    "prof",
    "class",
    "classes",
    "syllabus",
    "notes",
    "dbms",
    "dsa",
    "os",
    "algorithm",
    "exam",
    "marks",
    "grade",
    "assignment",
    "lab",
    "attendance",
    "hod",
    "teaching",
    "rushing",
    "study",
    "academic",
    "project",
    "viva",
    "internal",
    "timetable",
    "schedule",
    "projector",
    "classroom",
    "docker",
    "postgresql",
    "computer",
  ],
  Hostel: [
    "hostel",
    "mess",
    "food",
    "water",
    "cooler",
    "room",
    "wifi",
    "wi-fi",
    "internet",
    "electricity",
    "power",
    "fan",
    "ac",
    "washroom",
    "bathroom",
    "toilet",
    "laundry",
    "warden",
    "caretaker",
    "bed",
    "leak",
    "leaking",
    "plumbing",
    "geyser",
    "corridor",
    "block",
    "floor",
    "drinking",
    "bulb",
    "light",
    "mosquito",
    "hygiene",
    "canteen",
  ],
  Sports: [
    "sports",
    "ground",
    "stadium",
    "cricket",
    "football",
    "basketball",
    "badminton",
    "gym",
    "equipment",
    "racket",
    "racquet",
    "shuttle",
    "shuttlecock",
    "ball",
    "net",
    "track",
    "coach",
    "tournament",
    "court",
    "fitness",
    "jersey",
    "pitch",
    "floodlight",
    "locker",
    "practice",
  ],
  "Infrastructure/Admin": [
    "fee",
    "fees",
    "scholarship",
    "id card",
    "library",
    "bus",
    "transport",
    "parking",
    "certificate",
    "bonafide",
    "portal",
    "gate",
    "security",
    "admin",
    "office",
    "cleanliness",
    "campus",
    "medical",
    "infirmary",
    "receipt",
  ],
};

const SEVERITY_SIGNALS: { level: ComplaintSeverity; words: string[] }[] = [
  {
    level: "Urgent",
    words: [
      "urgent",
      "emergency",
      "broken",
      "no water",
      "short circuit",
      "fire",
      "shock",
      "unsafe",
      "harassment",
      "severe",
      "flooded",
      "poisoning",
      "injured",
      "locked out",
      "danger",
      "completely down",
      "days without",
    ],
  },
  {
    level: "High",
    words: [
      "again",
      "repeatedly",
      "rushing",
      "not shared",
      "missing",
      "failed",
      "leaking",
      "faulty",
      "torn",
      "spoiled",
      "unusable",
      "cannot",
      "can't",
      "weeks",
      "outage",
      "dirty",
      "blocked",
      "damaged",
    ],
  },
  {
    level: "Medium",
    words: [
      "slow",
      "delay",
      "delayed",
      "issue",
      "problem",
      "flickering",
      "need",
      "shortage",
      "low",
      "noise",
      "crowded",
      "unclear",
    ],
  },
];

export function getRoleDisplayName(role: UserRole): string {
  const map: Record<UserRole, string> = {
    admin: "System Admin",
    dean: "Dean of Academics",
    hod: "Head of Department (HOD)",
    warden: "Chief Hostel Warden",
    caretaker: "Hostel Caretaker",
    sports: "Sports Teacher",
    faculty: "Faculty",
    student: "Student",
  };
  return map[role];
}

export function getInitialAuthorityForCategory(
  category: ComplaintCategory
): UserRole {
  switch (category) {
    case "Academic/Faculty":
      return "hod";
    case "Hostel":
      return "caretaker";
    case "Sports":
      return "sports";
    case "Infrastructure/Admin":
    default:
      return "admin";
  }
}

export function getEscalatedAuthority(
  category: ComplaintCategory,
  currentAuthority: UserRole
): UserRole {
  if (category === "Academic/Faculty") {
    return currentAuthority === "hod" ? "dean" : "dean";
  }
  if (category === "Hostel") {
    return currentAuthority === "caretaker" ? "warden" : "dean";
  }
  if (category === "Sports") {
    return currentAuthority === "sports" ? "dean" : "admin";
  }
  return currentAuthority === "admin" ? "dean" : "dean";
}

function buildSuggestedTitle(
  text: string,
  category: ComplaintCategory
): string {
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (!cleaned) return `${category} Grievance`;
  const firstSentence = cleaned.split(/[.!?]/)[0]?.trim() ?? cleaned;
  if (firstSentence.length <= 58) return firstSentence;
  return `${firstSentence.slice(0, 55).trim()}...`;
}

/**
 * Smart client-side NLP/keyword classifier.
 * Structured cleanly so an external LLM endpoint (e.g. Gemini / OpenAI)
 * can be swapped in via `analyzeComplaintWithLLM` without touching UI callers.
 */
export function analyzeComplaintWithAI(text: string): AIAnalysisResult {
  const normalized = text.toLowerCase();
  const scores: Record<ComplaintCategory, number> = {
    "Academic/Faculty": 0,
    Hostel: 0,
    Sports: 0,
    "Infrastructure/Admin": 0,
  };
  const matchedByCategory: Record<ComplaintCategory, string[]> = {
    "Academic/Faculty": [],
    Hostel: [],
    Sports: [],
    "Infrastructure/Admin": [],
  };

  (Object.keys(CATEGORY_KEYWORDS) as ComplaintCategory[]).forEach((cat) => {
    for (const kw of CATEGORY_KEYWORDS[cat]) {
      if (normalized.includes(kw)) {
        scores[cat] += kw.includes(" ") ? 2.5 : 1.5;
        matchedByCategory[cat].push(kw);
      }
    }
  });

  let bestCategory: ComplaintCategory = "Infrastructure/Admin";
  let topScore = 0;
  (Object.keys(scores) as ComplaintCategory[]).forEach((cat) => {
    if (scores[cat] > topScore) {
      topScore = scores[cat];
      bestCategory = cat;
    }
  });

  let severity: ComplaintSeverity = "Low";
  const matchedSeverityWords: string[] = [];
  for (const tier of SEVERITY_SIGNALS) {
    const hits = tier.words.filter((w) => normalized.includes(w));
    if (hits.length > 0) {
      if (severity === "Low") {
        severity = tier.level;
      }
      matchedSeverityWords.push(...hits);
    }
  }

  // Boost to High if multiple urgency/impact words appear together
  if (severity === "Medium" && matchedSeverityWords.length >= 2) {
    severity = "High";
  }

  const targetAuthority = getInitialAuthorityForCategory(bestCategory);
  const matchedKeywords = Array.from(
    new Set([...matchedByCategory[bestCategory], ...matchedSeverityWords])
  ).slice(0, 6);

  const confidence =
    topScore === 0
      ? 68
      : Math.min(98, Math.round(74 + Math.min(topScore, 8) * 3));

  const targetAuthorityLabel = getRoleDisplayName(targetAuthority);
  const reasoning =
    matchedByCategory[bestCategory].length > 0
      ? `Detected ${bestCategory} domain signals (${matchedByCategory[bestCategory]
          .slice(0, 3)
          .join(", ")}) with ${severity.toLowerCase()} urgency → routed to ${targetAuthorityLabel}.`
      : `General campus administration context detected → routed to ${targetAuthorityLabel}.`;

  return {
    category: bestCategory,
    severity,
    targetAuthority,
    targetAuthorityLabel,
    suggestedTitle: buildSuggestedTitle(text, bestCategory),
    confidence,
    matchedKeywords,
    reasoning,
  };
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
  );
}

/**
 * Detects if a new complaint repeats an existing open or prior complaint
 * in the same category using token overlap similarity.
 */
export function findSimilarRepeatComplaint(
  newText: string,
  category: ComplaintCategory,
  existingComplaints: Complaint[]
): Complaint | null {
  const newTokens = tokenize(newText);
  if (newTokens.size < 2) return null;

  let bestMatch: Complaint | null = null;
  let bestScore = 0;

  for (const c of existingComplaints) {
    if (c.category !== category) continue;
    const existingTokens = tokenize(`${c.title} ${c.description}`);
    if (existingTokens.size === 0) continue;

    let overlap = 0;
    for (const token of newTokens) {
      if (existingTokens.has(token)) overlap++;
    }

    const unionSize = new Set([...newTokens, ...existingTokens]).size;
    const jaccard = unionSize > 0 ? overlap / unionSize : 0;
    const containment = overlap / Math.min(newTokens.size, existingTokens.size);

    if ((jaccard >= 0.28 || containment >= 0.48) && overlap >= 2) {
      const score = jaccard + containment;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = c;
      }
    }
  }

  return bestMatch;
}
