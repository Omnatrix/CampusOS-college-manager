import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { analyzeComplaintWithAI, getEscalatedAuthority } from "@/lib/aiComplaintRouter";

export interface AnalyzeComplaintResponse {
  category:
    | "Academic/Faculty"
    | "Hostel"
    | "Sports"
    | "Infrastructure/Admin";
  severity: "Low" | "Medium" | "High" | "Urgent";
  assignedRole: "hod" | "caretaker" | "sports" | "admin";
  escalationRole: "dean" | "warden" | "admin";
  summary: string;
  source?: "gemini" | "fallback";
  warning?: string;
}

const VALID_CATEGORIES = new Set<AnalyzeComplaintResponse["category"]>([
  "Academic/Faculty",
  "Hostel",
  "Sports",
  "Infrastructure/Admin",
]);

const VALID_SEVERITIES = new Set<AnalyzeComplaintResponse["severity"]>([
  "Low",
  "Medium",
  "High",
  "Urgent",
]);

function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function normalizeRouting(
  raw: Partial<AnalyzeComplaintResponse>
): AnalyzeComplaintResponse {
  const category: AnalyzeComplaintResponse["category"] = VALID_CATEGORIES.has(
    raw.category as AnalyzeComplaintResponse["category"]
  )
    ? (raw.category as AnalyzeComplaintResponse["category"])
    : "Infrastructure/Admin";

  const severity: AnalyzeComplaintResponse["severity"] = VALID_SEVERITIES.has(
    raw.severity as AnalyzeComplaintResponse["severity"]
  )
    ? (raw.severity as AnalyzeComplaintResponse["severity"])
    : "Medium";

  let assignedRole: AnalyzeComplaintResponse["assignedRole"] = "admin";
  let escalationRole: AnalyzeComplaintResponse["escalationRole"] = "dean";

  switch (category) {
    case "Academic/Faculty":
      assignedRole = "hod";
      escalationRole = "dean";
      break;
    case "Hostel":
      assignedRole = "caretaker";
      escalationRole = "warden";
      break;
    case "Sports":
      assignedRole = "sports";
      escalationRole = raw.escalationRole === "admin" ? "admin" : "dean";
      break;
    case "Infrastructure/Admin":
    default:
      assignedRole = "admin";
      escalationRole = "dean";
      break;
  }

  return {
    category,
    severity,
    assignedRole,
    escalationRole,
    summary:
      typeof raw.summary === "string" && raw.summary.trim().length > 0
        ? raw.summary.trim()
        : "Campus grievance submitted for review.",
  };
}

function buildFallbackResponse(
  title: string,
  description: string,
  warning: string
): AnalyzeComplaintResponse {
  const local = analyzeComplaintWithAI(`${title} ${description}`.trim());
  const esc = getEscalatedAuthority(local.category, local.targetAuthority);
  return {
    ...normalizeRouting({
      category: local.category,
      severity: local.severity,
      assignedRole:
        local.targetAuthority === "hod" ||
        local.targetAuthority === "caretaker" ||
        local.targetAuthority === "sports" ||
        local.targetAuthority === "admin"
          ? local.targetAuthority
          : "admin",
      escalationRole:
        esc === "dean" || esc === "warden" || esc === "admin" ? esc : "dean",
      summary: local.suggestedTitle,
    }),
    source: "fallback",
    warning,
  };
}

export async function POST(request: Request) {
  let body: { title?: string; description?: string };
  try {
    body = (await request.json()) as {
      title?: string;
      description?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const description = body?.description?.trim() ?? "";
  const title = body?.title?.trim() ?? "";

  if (description.length < 5) {
    return NextResponse.json(
      { error: "Complaint description must be at least 5 characters." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    return NextResponse.json(
      buildFallbackResponse(
        title,
        description,
        "GEMINI_API_KEY is not configured; classified using keyword fallback."
      ),
      { status: 200 }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are a university grievance triage classifier. Analyze the student complaint below and classify it into exact JSON fields.

Rules:
- category MUST be one of: "Academic/Faculty", "Hostel", "Sports", "Infrastructure/Admin"
- severity MUST be one of: "Low", "Medium", "High", "Urgent"
- Routing rules:
  - Academic/Faculty (teachers, lectures, syllabus, notes, labs, exams, attendance) -> assignedRole: "hod", escalationRole: "dean"
  - Hostel (hostel rooms, water cooler, mess food, wi-fi, electricity, washroom, plumbing) -> assignedRole: "caretaker", escalationRole: "warden"
  - Sports (grounds, courts, gym, sports equipment, matches) -> assignedRole: "sports", escalationRole: "dean"
  - Infrastructure/Admin (fees, ID card, library, transport, security, admin office) -> assignedRole: "admin", escalationRole: "dean"
- summary: A brief, neutral 1-line summary of the issue (max 120 characters).

Complaint Title: ${title || "(none provided)"}
Complaint Description: ${description}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              enum: [
                "Academic/Faculty",
                "Hostel",
                "Sports",
                "Infrastructure/Admin",
              ],
            },
            severity: {
              type: Type.STRING,
              enum: ["Low", "Medium", "High", "Urgent"],
            },
            assignedRole: {
              type: Type.STRING,
              enum: ["hod", "caretaker", "sports", "admin"],
            },
            escalationRole: {
              type: Type.STRING,
              enum: ["dean", "warden", "admin"],
            },
            summary: {
              type: Type.STRING,
            },
          },
          required: [
            "category",
            "severity",
            "assignedRole",
            "escalationRole",
            "summary",
          ],
        },
      },
    });

    const cleanedJson = stripMarkdownCodeFences(response.text ?? "{}");
    const parsed = JSON.parse(cleanedJson) as Partial<AnalyzeComplaintResponse>;
    const normalized = normalizeRouting(parsed);

    return NextResponse.json(
      { ...normalized, source: "gemini" },
      { status: 200 }
    );
  } catch (err) {
    console.error("[/api/analyze-complaint] Gemini call failed, using fallback:", err);
    return NextResponse.json(
      buildFallbackResponse(
        title,
        description,
        "Gemini API unavailable or rate-limited; classified using keyword fallback."
      ),
      { status: 200 }
    );
  }
}
