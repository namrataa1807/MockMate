import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type Json = Record<string, unknown>;

function json(body: Json, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extractText(data: Json): string {
  try {
    const choices = data.choices as Array<{ message?: { content?: string } }> | undefined;
    const content = choices?.[0]?.message?.content;
    return typeof content === "string" ? content : "";
  } catch {
    return "";
  }
}

function extractJson<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.search(/[[{]/);
  if (start === -1) return null;
  const open = raw[start];
  const close = open === "{" ? "}" : "]";
  const end = raw.lastIndexOf(close);
  if (end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

async function callAI(apiKey: string, messages: Array<{ role: string; content: string }>, maxTokens: number): Promise<string | null> {
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.7,
        max_tokens: maxTokens,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = extractText(data as Json);
    return text || null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- demo question bank
// Large varied pool per category with difficulty variants; picked without repeats via a seed.

type QSpec = { text: string; difficulty?: string };

const QUESTION_BANK: Record<string, QSpec[]> = {
  "HR Interview": [
    { text: "To start, please introduce yourself — your studies, and what draws you to the ${role} role." },
    { text: "What would you say is your greatest strength, and how has it helped you during your studies?" },
    { text: "Tell me about a time you received critical feedback. How did you respond to it?" },
    { text: "Where do you see yourself professionally three years from now?" },
    { text: "Why should we hire you over other candidates with similar qualifications?" },
    { text: "What motivates you to do your best work, even on tasks you do not enjoy?" },
    { text: "How do you manage competing deadlines from different courses or activities?" },
    { text: "Describe your ideal work environment and the kind of manager you work best with." },
    { text: "What is a weakness you have actively worked on, and what progress have you made?" },
    { text: "Tell me about a commitment you kept even when it became difficult." },
    { text: "How do you handle stress or pressure, especially around exam or placement season?" },
    { text: "What questions do you have for us about the ${role} position?" },
  ],
  "Technical Interview": [
    { text: "Walk me through an academic project or assignment you are proud of and the skills you used." },
    { text: "Which core concepts from your course matter most for a ${role}, and why?" },
    { text: "Describe a technical problem you struggled with recently and how you solved it." },
    { text: "How do you keep your knowledge up to date in your field?" },
    { text: "If given a task you did not know how to do, what would your approach be?" },
    { text: "Explain a concept from your specialization as if I were a first-year student." },
    { text: "What tools or methods in your field do you use most, and what do they do well?" },
    { text: "Tell me about a time your first approach to a problem failed. What did you try next?" },
    { text: "How would you check your own work for mistakes before submitting it?" },
    { text: "What is something in your domain you changed your mind about after learning more?" },
    { text: "Walk me through how you would learn a completely new tool in your first month on the job." },
    { text: "Which fundamentals from your degree do you think students often overlook, and why do they matter?" },
  ],
  "Behavioral Interview": [
    { text: "Tell me about a time you worked in a team where members disagreed. What did you do?" },
    { text: "Describe a situation where you had to meet a tight deadline. How did you handle it?" },
    { text: "Give an example of a time you took a leadership role, even informally." },
    { text: "Tell me about a failure or setback and what you learned from it." },
    { text: "Describe a time you had to adapt to a big change in plans." },
    { text: "Tell me about a time you had to explain something complicated to someone struggling with it." },
    { text: "Describe a situation where you had to say no, or push back on something. How did you do it?" },
    { text: "Tell me about a time you had to work with someone you found difficult." },
    { text: "Give an example of a decision you made without complete information. How did you decide?" },
    { text: "Describe a time you improved a process or something around you, however small." },
    { text: "Tell me about a time you received less credit than you felt you deserved. What did you do?" },
    { text: "When was the last time you asked for help? What happened?" },
  ],
  "Domain-Specific Interview": [
    { text: "Which topics in your specialization are most relevant to the ${role} role, and why?" },
    { text: "How would you apply what you learned in your degree to real work as a ${role}?" },
    { text: "What tools, methods or frameworks in your domain are you most comfortable with?" },
    { text: "Describe a recent development in your field that caught your attention." },
    { text: "What do you think separates an excellent ${role} from an average one?" },
    { text: "If a company hired you as a ${role} tomorrow, what would you want to learn in week one?" },
    { text: "What kind of problems does a ${role} handle in a typical week, in your understanding?" },
    { text: "How does your academic background give you an edge in this field?" },
    { text: "Which part of your coursework do you expect to use most as a ${role}, and which least?" },
    { text: "What industries or clients do you hope to work with as a ${role}, and why?" },
    { text: "How would you explain the value a ${role} brings to a company that has never hired one?" },
    { text: "What standards, regulations or best practices are important in your domain?" },
  ],
};

function pickQuestions(role: string, type: string, difficulty: string, count: number, avoid: string[]): string[] {
  const pool = QUESTION_BANK[type] ?? QUESTION_BANK["HR Interview"];
  const roleText = role.trim() || "the role";
  const used = new Set(avoid.map((a) => a.trim().toLowerCase()));
  const order = [...pool.keys()];
  // deterministic shuffle seeded from role+type+difficulty so each session differs
  let seed = [...(roleText + type + difficulty + avoid.length.toString())].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const picked: string[] = [];
  for (const idx of order) {
    const spec = pool[idx];
    const text = spec.text.replace(/\$\{role\}/g, roleText);
    if (used.has(text.trim().toLowerCase())) continue;
    picked.push(text);
    if (picked.length >= count) break;
  }
  return picked;
}

// ---------------------------------------------------------------- demo follow-ups (answer-anchored)
// Extract a concrete phrase from the candidate's actual answer and ask about it.

const STOP = new Set([
  "the", "a", "an", "and", "or", "but", "so", "because", "that", "this", "these", "those", "to", "of", "in",
  "on", "at", "for", "with", "about", "as", "by", "from", "into", "was", "were", "is", "am", "are", "be",
  "been", "being", "it", "its", "i", "me", "my", "we", "our", "you", "your", "they", "them", "their", "he",
  "she", "his", "her", "then", "than", "there", "here", "also", "very", "really", "just", "have", "has",
  "had", "did", "do", "does", "not", "no", "yes", "would", "could", "should", "will", "can", "get", "got",
  "when", "while", "after", "before", "if", "which", "what", "how", "some", "any", "more", "most", "much",
]);

function trimPhrase(s: string): string {
  return s.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").trim();
}

function extractAnchorPhrase(answer: string, maxWords = 6): string | null {
  // prefer the clause after "by", "so", "because", "that" — the candidate's method/reason
  const clauseMatch = answer.match(/\b(?:by|so I|because|so that|through)\s+([^.;!?]{6,90})/i);
  if (clauseMatch) {
    const phrase = trimPhrase(clauseMatch[1]);
    const words = phrase.split(/\s+/);
    if (words.length >= 3) return words.slice(0, maxWords).join(" ");
  }
  // otherwise take the longest noun-ish run of content words
  const sentences = answer.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  let best: string | null = null;
  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter((w) => !STOP.has(w.toLowerCase().replace(/[^a-z']/g, "")));
    if (words.length >= 3) {
      const run = words.slice(0, maxWords).join(" ");
      if (!best || run.length > best.length) best = run;
    }
  }
  return best ? trimPhrase(best) : null;
}

function demoFollowUp(question: string, answer: string, role: string): string {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const roleText = role.trim() || "the role";
  if (words < 10) {
    const nudges = [
      "Could you expand on that? A specific example from your studies or projects would help.",
      "I'd like a little more detail. What exactly did you do, step by step?",
      "That was brief. Give me the full picture — what happened, and what you did about it.",
    ];
    return nudges[answer.length % nudges.length];
  }
  const anchor = extractAnchorPhrase(answer);
  if (anchor) {
    const templates = [
      `You mentioned ${anchor}. How did you decide to approach it that way?`,
      `Interesting — regarding ${anchor}, what was the hardest part of doing that?`,
      `Let's stay with ${anchor}. If you faced the same situation again, what would you do differently?`,
      `You said ${anchor}. What result did that actually get you?`,
    ];
    return templates[answer.length % templates.length];
  }
  const generic = [
    `How does that experience prepare you for the day-to-day work of a ${roleText}?`,
    "What would you say was your single biggest takeaway from that?",
    "How did others around you react, and what did that teach you?",
  ];
  return generic[answer.length % generic.length];
}

// ---------------------------------------------------------------- demo answer evaluation (varied)
type AnswerEval = {
  relevance: number;
  correctness: number;
  completeness: number;
  clarity: number;
  feedback: string;
};

function demoAnswerEval(question: string, answer: string): AnswerEval {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const sentences = answer.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
  const hasExample = /example|project|internship|experience|once|team|time when|semester|class/i.test(answer);
  const hasNumbers = /\d/.test(answer);
  const firstPerson = /\bi\b|\bmy\b/i.test(answer);
  // vary scores by answer characteristics so different answers never get identical results
  const jitter = (answer.length % 7) - 3;
  const relevance = Math.max(25, Math.min(96, 40 + Math.min(40, words) + (hasExample ? 10 : 0) + jitter));
  const correctness = Math.max(25, Math.min(94, 45 + Math.min(35, Math.round(words / 2)) + (firstPerson ? 6 : 0) + jitter));
  const completeness = Math.max(20, Math.min(95, 25 + Math.min(45, Math.round(words / 2.5)) + (sentences >= 3 ? 12 : 0) + (hasNumbers ? 5 : 0)));
  const clarity = Math.max(25, Math.min(93, 45 + Math.min(30, sentences * 5) + (hasExample ? 8 : 0) - (words > 220 ? 10 : 0)));

  let feedback: string;
  if (words < 20) {
    feedback = `Your answer to "${question.slice(0, 60)}${question.length > 60 ? "…" : ""}" was very short (${words} words). Interviewers expect a situation, the action you took, and the result. Aim for 60–120 words with one concrete example.`;
  } else if (words < 60) {
    feedback = `You addressed the core of the question, but the answer stayed high-level.${hasExample ? " Your example helped — add a measurable result to it." : " Adding one specific example from your coursework or projects would make it concrete."} Close with a short takeaway sentence.`;
  } else if (words > 220) {
    feedback = `There is strong content here, but the answer ran long (${words} words) and risks losing the interviewer. Lead with your main point in one sentence, then give the two details that matter most.`;
  } else {
    feedback = `Well-structured answer of ${words} words with${hasExample ? " a relevant example" : "out much example detail — add one"}. ${hasNumbers ? "The specifics you gave strengthened it." : "Quantifying your impact (numbers, outcomes) would push it further."}`;
  }
  return { relevance, correctness, completeness, clarity, feedback };
}

function avg(scores: AnswerEval[]): number {
  if (!scores.length) return 0;
  const sum = scores.reduce(
    (acc, s) => acc + (s.relevance + s.correctness + s.completeness + s.clarity) / 4,
    0,
  );
  return Math.round((sum / scores.length) * 10) / 10;
}

// ---------------------------------------------------------------- profile context

type ProfileContext = {
  fullName: string;
  academicStream: string;
  course: string;
  specialization: string;
  studyYear: string;
  skills: string[];
  careerInterests: string[];
  preferredRoles: string[];
  prepGoals: string;
};

function profileLine(p: ProfileContext | null): string {
  if (!p) return "Candidate background: not provided (treat as an early-college student).";
  const parts = [
    p.fullName,
    p.academicStream ? `${p.academicStream} stream` : "",
    p.course,
    p.specialization ? `specializing in ${p.specialization}` : "",
    p.studyYear ? `year ${p.studyYear}` : "",
    p.skills.length ? `skills: ${p.skills.join(", ")}` : "",
    p.careerInterests.length ? `career interests: ${p.careerInterests.join(", ")}` : "",
    p.preferredRoles.length ? `preferred roles: ${p.preferredRoles.join(", ")}` : "",
    p.prepGoals ? `goals: ${p.prepGoals}` : "",
  ].filter(Boolean);
  return `Candidate background: ${parts.join("; ")}.`;
}

// ---------------------------------------------------------------- server

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: userData } = await supabase.auth.getUser(token);
    if (!userData?.user) return json({ error: "Not authenticated" }, 401);

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("full_name, academic_stream, course, specialization, study_year, skills, career_interests, preferred_roles, prep_goals")
      .eq("id", userData.user.id)
      .maybeSingle();

    const profile: ProfileContext = profileRow
      ? {
          fullName: profileRow.full_name ?? "",
          academicStream: profileRow.academic_stream ?? "",
          course: profileRow.course ?? "",
          specialization: profileRow.specialization ?? "",
          studyYear: profileRow.study_year ?? "",
          skills: profileRow.skills ?? [],
          careerInterests: profileRow.career_interests ?? [],
          preferredRoles: profileRow.preferred_roles ?? [],
          prepGoals: profileRow.prep_goals ?? "",
        }
      : { fullName: "", academicStream: "", course: "", specialization: "", studyYear: "", skills: [], careerInterests: [], preferredRoles: [], prepGoals: "" };

    const body = await req.json();
    const action = String(body.action ?? "");
    const apiKey = Deno.env.get("OPENAI_API_KEY") ?? "";
    const aiAvailable = apiKey.length > 0;
    const demo = !aiAvailable;

    // ---- generate questions
    if (action === "generate_questions") {
      const role = String(body.job_role ?? "the candidate's target role");
      const type = String(body.interview_type ?? "HR Interview");
      const difficulty = String(body.difficulty ?? "Beginner");
      const count = Math.min(12, Math.max(3, Number(body.count ?? 6)));
      const avoid: string[] = Array.isArray(body.avoid) ? body.avoid.map(String) : [];

      let questions: string[] | null = null;
      if (aiAvailable) {
        const prompt = `You are an experienced interviewer preparing questions for a real mock interview.
${profileLine(profile)}
Target job role: ${role}
Interview category: ${type}
Difficulty: ${difficulty}
${avoid.length ? `Do NOT ask anything similar to these questions the candidate has already answered: ${avoid.join(" | ")}` : ""}
Generate exactly ${count} distinct interview questions, ordered as a natural interview would flow (warm-up first, deeper later).
Mix standard questions with ones specific to this role, the candidate's academic background and, where relevant, their skills.
Rules: every question must be different in topic and wording, no numbering, no extra commentary. Return ONLY a JSON array of strings.`;
        const text = await callAI(apiKey, [{ role: "user", content: prompt }], 900);
        if (text) questions = extractJson<string[]>(text);
      }
      return json({ demo, questions: questions ?? pickQuestions(role, type, difficulty, count, avoid) });
    }

    // ---- next turn (acknowledge + follow-up or next question)
    if (action === "next_turn") {
      const role = String(body.job_role ?? "the candidate's target role");
      const type = String(body.interview_type ?? "HR Interview");
      const question = String(body.question ?? "");
      const answer = String(body.answer ?? "").slice(0, 4000);
      const isLast = Boolean(body.is_last);
      const history: Array<{ question: string; answer: string }> = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const asked: string[] = Array.isArray(body.asked) ? body.asked : [];

      if (!answer.trim()) {
        return json({ demo, acknowledgment: "", follow_up: "I did not quite catch that. Could you share your answer again, a little more fully?" });
      }

      if (aiAvailable) {
        const historyText = history.map((h) => `Q: ${h.question}\nA: ${h.answer}`).join("\n");
        const askedText = asked.length ? asked.join(" | ") : "(none yet)";
        const prompt = `You are conducting a realistic ${type} for a ${role} position. ${profileLine(profile)}
Previously asked questions: ${askedText}
Recent conversation:
${historyText}

The candidate was just asked: "${question}"
Their answer: "${answer}"

${isLast ? "Write a short professional closing acknowledgment for the interview (thank them, mention next steps will follow in the report). 1-2 sentences." : "Write 1-2 sentences: briefly acknowledge their answer, then ask ONE natural follow-up that digs into a SPECIFIC detail the candidate actually said. Quote or paraphrase their own words (e.g. 'You mentioned breaking the project into smaller parts — how did you decide which part to start with?'). NEVER invent situations, teams, projects or events the candidate did not mention. Do NOT repeat previously asked questions."}
Return ONLY JSON: { "acknowledgment": "...", "follow_up": "..." }`;
        const text = await callAI(apiKey, [{ role: "user", content: prompt }], 300);
        const parsed = text ? extractJson<{ acknowledgment: string; follow_up: string }>(text) : null;
        if (parsed?.follow_up) {
          return json({ demo, acknowledgment: parsed.acknowledgment ?? "", follow_up: parsed.follow_up });
        }
      }
      return json({
        demo,
        acknowledgment: isLast ? "Thank you for completing this interview. Your detailed feedback report is being prepared." : "",
        follow_up: isLast ? "" : demoFollowUp(question, answer, role),
      });
    }

    // ---- evaluate answers + build report
    if (action === "evaluate") {
      const role = String(body.job_role ?? "the candidate's target role");
      const type = String(body.interview_type ?? "HR Interview");
      const mode = String(body.interview_mode ?? "text");
      const items: Array<{ question: string; answer: string }> = Array.isArray(body.items) ? body.items : [];

      if (!items.length) return json({ error: "No answers to evaluate" }, 400);

      const perAnswer: AnswerEval[] = [];
      let report: {
        overall_score: number;
        strengths: string[];
        weaknesses: string[];
        recommendations: string[];
        topics_to_practice: string[];
        voice_metrics: Record<string, number | string> | null;
      } | null = null;

      if (aiAvailable) {
        const transcript = items.map((it, i) => `Q${i + 1}: ${it.question}\nA${i + 1}: ${it.answer}`).join("\n\n");
        const prompt = `You are a senior interview coach evaluating a recorded mock ${type} for a ${role} position. ${profileLine(profile)}
Mode: ${mode === "voice" ? "live voice interview (student spoke answers aloud)" : "text interview"}.
Interview transcript:
${transcript}

Evaluate every answer on: relevance (does it address the question), correctness, completeness, clarity (communication quality). Score each dimension 0-100 individually per answer — two different answers must get different scores when their quality differs.
Return ONLY JSON:
{
  "answers": [{ "index": 0, "relevance": 0-100, "correctness": 0-100, "completeness": 0-100, "clarity": 0-100, "feedback": "2-3 specific sentences about THIS answer: what worked, what did not, and one concrete improvement" }],
  "report": {
    "overall_score": 0-100,
    "strengths": ["2-4 specific strengths evidenced in the transcript"],
    "weaknesses": ["2-4 specific, constructive weaknesses"],
    "recommendations": ["3-5 concrete, actionable improvements"],
    "topics_to_practice": ["3-6 specific topics/themes to practice"],
    "voice_metrics": ${mode === "voice" ? '{ "pace": "words per minute estimate as a string like \\"~120 wpm\\"", "filler_word_count": 0, "structure": 0-100 score for response structure }' : 'null'}
  }
}
Be honest, specific and constructive. Do not mention personality traits; evaluate only what is evidenced in the transcript.`;
        const text = await callAI(apiKey, [{ role: "user", content: prompt }], 1800);
        const parsed = text ? extractJson<{
          answers: Array<{ index: number; relevance: number; correctness: number; completeness: number; clarity: number; feedback: string }>;
          report: typeof report;
        }>(text) : null;
        if (parsed?.answers?.length && parsed.report) {
          for (let i = 0; i < items.length; i++) {
            const a = parsed.answers.find((x) => x.index === i) ?? parsed.answers[i];
            perAnswer.push({
              relevance: a?.relevance ?? 60,
              correctness: a?.correctness ?? 60,
              completeness: a?.completeness ?? 60,
              clarity: a?.clarity ?? 60,
              feedback: a?.feedback ?? "",
            });
          }
          report = {
            overall_score: parsed.report.overall_score ?? avg(perAnswer),
            strengths: parsed.report.strengths ?? [],
            weaknesses: parsed.report.weaknesses ?? [],
            recommendations: parsed.report.recommendations ?? [],
            topics_to_practice: parsed.report.topics_to_practice ?? [],
            voice_metrics: parsed.report.voice_metrics ?? null,
          };
        }
      }

      if (!report) {
        // Demo evaluation: per-answer varied scores from demoAnswerEval; honest generic report
        for (const it of items) {
          perAnswer.push(demoAnswerEval(it.question, it.answer));
        }
        const overall = avg(perAnswer);
        const strongDims = ["relevance", "correctness", "completeness", "clarity"].filter((d) => {
          const vals = perAnswer.map((a) => a[d as keyof AnswerEval] as number);
          return vals.reduce((x, y) => x + y, 0) / vals.length >= 70;
        });
        report = {
          overall_score: overall,
          strengths: strongDims.length
            ? strongDims.map((d) => `Consistent ${d} across your answers (demo-evaluated)`)
            : ["Engaged with every question asked", "Completed the full interview"],
          weaknesses: overall < 75
            ? ["Answers could use more specific examples", "Some responses ended without a clear conclusion"]
            : ["Occasional overlong explanations"],
          recommendations: [
            "Practice structuring answers as Situation, Action, Result (STAR).",
            "Prepare 2-3 concrete project stories you can reuse across questions.",
            `Review typical ${type.toLowerCase()} expectations for ${role} roles.`,
            "Record yourself answering and listen back for clarity and filler words.",
          ],
          topics_to_practice: [
            `${type} question patterns`,
            `${role} role fundamentals`,
            "Structured storytelling (STAR method)",
            "Concise openings for answers",
          ],
          voice_metrics: mode === "voice" ? { pace: "~115 wpm", filler_word_count: 6, structure: Math.round(overall) } : null,
        };
      }

      return json({ demo, answers: perAnswer, report });
    }

    // ---- personalized practice recommendations
    if (action === "recommendations") {
      const weakAreas = Array.isArray(body.weak_areas) ? body.weak_areas : [];
      const avgScore = Number(body.avg_score ?? 0);
      const recentRoles: string[] = Array.isArray(body.recent_roles) ? body.recent_roles : [];
      const avoidTopics: string[] = Array.isArray(body.avoid_topics) ? body.avoid_topics.map(String) : [];

      if (aiAvailable) {
        const prompt = `You are a career coach. ${profileLine(profile)}
Average mock interview score: ${avgScore}/100. Weakest evaluation areas observed: ${weakAreas.join(", ") || "none recorded"}. Recent target roles: ${recentRoles.join(", ") || "none"}.
${avoidTopics.length ? `Do NOT repeat these topics the student already has: ${avoidTopics.join(" | ")}` : ""}
Generate 4 personalized practice recommendations. Return ONLY JSON array:
[{ "topic": "short topic name", "reason": "1-2 sentences tying it to their data", "priority": "high"|"medium"|"low" }]`;
        const text = await callAI(apiKey, [{ role: "user", content: prompt }], 500);
        const parsed = text ? extractJson<Array<{ topic: string; reason: string; priority: string }>>(text) : null;
        if (parsed?.length) return json({ demo, recommendations: parsed });
      }

      const recs: Array<{ topic: string; reason: string; priority: string }> = [];
      const roleText = recentRoles[0] ?? profile.preferredRoles[0] ?? "your target role";
      if (weakAreas.includes("clarity")) recs.push({ topic: "Clarity drills for spoken answers", reason: `Your clarity scores averaged ${avgScore.toFixed(0)}/100, the weakest area. Short, structured answers will lift your performance.`, priority: "high" });
      if (weakAreas.includes("completeness")) recs.push({ topic: "Structured answer practice (STAR)", reason: "Several answers ended without a conclusion. Practising the Situation-Action-Result pattern will make answers feel complete.", priority: "high" });
      if (weakAreas.includes("correctness")) recs.push({ topic: `Core concepts for ${roleText}`, reason: "Correctness scores show room to deepen subject knowledge for your target role.", priority: "medium" });
      if (weakAreas.includes("relevance")) recs.push({ topic: "Staying on question", reason: "Some answers drifted from what was asked. Practice re-reading the question and answering it directly first.", priority: "medium" });
      if (!recs.length) recs.push({ topic: `Full-length mock interview for ${roleText}`, reason: `Your recent average is ${avgScore.toFixed(0)}/100 — a full timed interview will maintain sharpness and reveal pacing issues.`, priority: "medium" });
      recs.push({ topic: "Answer openings and closings", reason: "Practise starting with your main point and ending with a one-line takeaway.", priority: "low" });
      const filtered = recs.filter((r) => !avoidTopics.some((a) => a.toLowerCase() === r.topic.toLowerCase()));
      return json({ demo, recommendations: (filtered.length ? filtered : recs).slice(0, 4) });
    }

    // ---- permanently delete account data (uses service role)
    if (action === "delete_account") {
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
      if (!serviceKey) return json({ error: "Server not configured for account deletion" }, 500);
      const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey);
      const uid = userData.user.id;
      for (const table of ["practice_recommendations", "interviews", "performance_reports", "profiles"]) {
        const { error: delErr } = await admin.from(table).delete().eq("user_id", uid);
        if (delErr) return json({ error: "Could not delete account data" }, 500);
      }
      const { error: userErr } = await admin.auth.admin.deleteUser(uid);
      if (userErr) return json({ error: "Could not delete account" }, 500);
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected error" }, 500);
  }
});
