import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { formatMonthLabel } from './analytics';
import type {
  CoachFeedbackResult,
  EmployeeProfile,
  EmployeeTrajectoryBrief,
  MonthlyReview,
  TeamPulseResult,
} from './types';

export type AIProviderName = 'gemini' | 'groq' | 'unconfigured';

export class AIConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AIConfigurationError';
  }
}

export function getAIProviderStatus(): {
  configured: boolean;
  provider: AIProviderName;
  model: string | null;
} {
  if (process.env.GEMINI_API_KEY?.trim()) {
    return {
      configured: true,
      provider: 'gemini',
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    };
  }
  if (process.env.GROQ_API_KEY?.trim()) {
    return {
      configured: true,
      provider: 'groq',
      model: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    };
  }
  return { configured: false, provider: 'unconfigured', model: null };
}

const coachResponseSchema = z.object({
  alignmentStatus: z.enum(['aligned', 'score_comment_gap', 'too_vague']),
  headline: z.string().min(1),
  observations: z.array(z.string().min(1)).min(1).max(4),
  suggestedComment: z.string().min(10),
  nextMonthAction: z.string().min(5),
});

const coachJsonSchema = {
  type: 'object',
  properties: {
    alignmentStatus: {
      type: 'string',
      enum: ['aligned', 'score_comment_gap', 'too_vague'],
      description:
        'Whether the written comment matches the numeric scores and gives actionable detail.',
    },
    headline: {
      type: 'string',
      description: 'Short 6-12 word assessment headline for the manager.',
    },
    observations: {
      type: 'array',
      items: { type: 'string' },
      description:
        '1 to 3 concrete observations comparing current scores, draft comment, and past months.',
    },
    suggestedComment: {
      type: 'string',
      description:
        'Constructive, specific 2-3 sentence check-in comment ready for the manager to review and use.',
    },
    nextMonthAction: {
      type: 'string',
      description: 'One concrete focus action for next month.',
    },
  },
  required: [
    'alignmentStatus',
    'headline',
    'observations',
    'suggestedComment',
    'nextMonthAction',
  ],
};

const employeeBriefSchema = z.object({
  headline: z.string().min(1),
  strengths: z.array(z.string().min(1)).min(1).max(3),
  focusArea: z.object({
    dimension: z.enum(['Output Quality', 'Attendance', 'Teamwork', 'Consistency']),
    summary: z.string().min(5),
    concreteSteps: z.array(z.string().min(3)).min(1).max(3),
  }),
  trajectorySummary: z.string().min(10),
});

const employeeBriefJsonSchema = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Short encouraging headline summarizing recent progress.',
    },
    strengths: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 3 concrete strengths backed by recent review evidence.',
    },
    focusArea: {
      type: 'object',
      properties: {
        dimension: {
          type: 'string',
          enum: ['Output Quality', 'Attendance', 'Teamwork', 'Consistency'],
        },
        summary: { type: 'string' },
        concreteSteps: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['dimension', 'summary', 'concreteSteps'],
    },
    trajectorySummary: {
      type: 'string',
      description: '2-3 sentence narrative covering score progression over time.',
    },
  },
  required: ['headline', 'strengths', 'focusArea', 'trajectorySummary'],
};

const teamPulseSchema = z.object({
  executiveSummary: z.string().min(10),
  attentionSignals: z
    .array(
      z.object({
        employeeId: z.string(),
        employeeName: z.string(),
        signal: z.string(),
        recommendedAction: z.string(),
      })
    )
    .max(5),
  topMomentum: z
    .array(
      z.object({
        employeeId: z.string(),
        employeeName: z.string(),
        highlight: z.string(),
      })
    )
    .max(4),
  departmentThemes: z.array(z.string()).min(1).max(4),
});

const teamPulseJsonSchema = {
  type: 'object',
  properties: {
    executiveSummary: {
      type: 'string',
      description: '2-3 sentence operational overview of the team this month.',
    },
    attentionSignals: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          employeeId: { type: 'string' },
          employeeName: { type: 'string' },
          signal: { type: 'string' },
          recommendedAction: { type: 'string' },
        },
        required: ['employeeId', 'employeeName', 'signal', 'recommendedAction'],
      },
    },
    topMomentum: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          employeeId: { type: 'string' },
          employeeName: { type: 'string' },
          highlight: { type: 'string' },
        },
        required: ['employeeId', 'employeeName', 'highlight'],
      },
    },
    departmentThemes: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'executiveSummary',
    'attentionSignals',
    'topMomentum',
    'departmentThemes',
  ],
};

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function runStructuredPrompt<T>(opts: {
  systemInstruction: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
  zodSchema: z.ZodType<T>;
}): Promise<{ data: T; providerLabel: string }> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const primaryModel =
      process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    const candidateModels = Array.from(
      new Set([
        primaryModel,
        'gemini-3.5-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-4-hydrogen',
      ])
    );
    const client = new GoogleGenAI({
      apiKey: geminiKey,
      httpOptions: { timeout: 25_000 },
    });

    let lastError: unknown;
    for (const model of candidateModels) {
      try {
        const interaction = await client.interactions.create({
          model,
          system_instruction: opts.systemInstruction,
          input: opts.userPrompt,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: opts.jsonSchema,
          },
        });

        const rawText = interaction.output_text;
        if (!rawText) {
          throw new Error('Gemini API returned an empty response.');
        }

        const parsed = opts.zodSchema.parse(JSON.parse(stripCodeFences(rawText)));
        return { data: parsed, providerLabel: `Gemini (${model})` };
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient = /\b(429|503|504|overloaded|high demand|timeout)\b/i.test(msg);
        if (!isTransient) {
          throw err;
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('All Gemini fallback models failed.');
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const model = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${opts.systemInstruction}\nReturn strictly valid JSON matching this schema:\n${JSON.stringify(opts.jsonSchema)}`,
          },
          { role: 'user', content: opts.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Groq API error (${res.status}): ${errBody}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = json.choices?.[0]?.message?.content;
    if (!rawText) {
      throw new Error('Groq API returned an empty response.');
    }

    const parsed = opts.zodSchema.parse(JSON.parse(stripCodeFences(rawText)));
    return { data: parsed, providerLabel: `Groq (${model})` };
  }

  throw new AIConfigurationError(
    'No free AI API key configured. Set GEMINI_API_KEY (free at aistudio.google.com/apikey) or GROQ_API_KEY in .env.local.'
  );
}

export function buildCoachPrompt(params: {
  employee: Omit<EmployeeProfile, 'passcode'>;
  month: string;
  scores: { output_quality: number; attendance: number; teamwork: number };
  draftComment: string;
  history: MonthlyReview[];
}): string {
  const historyLines =
    params.history.length === 0
      ? 'No prior monthly check-ins recorded yet.'
      : [...params.history]
          .sort((a, b) => b.review_month.localeCompare(a.review_month))
          .slice(0, 6)
          .map(
            (r) =>
              `- ${r.review_month}: Output=${r.output_quality}/5, Attendance=${r.attendance}/5, Teamwork=${r.teamwork}/5 (Overall ${r.overall_score}) | "${r.comment}"`
          )
          .join('\n');

  return [
    `Employee: ${params.employee.name} (${params.employee.title}, ${params.employee.department}, ${params.employee.location})`,
    `Review Month: ${formatMonthLabel(params.month)} (${params.month})`,
    `Proposed Scores (1-5): Output Quality=${params.scores.output_quality}, Attendance=${params.scores.attendance}, Teamwork=${params.scores.teamwork}`,
    `Manager Draft Comment: ${params.draftComment.trim() ? `"${params.draftComment.trim()}"` : '(empty — manager wants an initial structured draft from scores & history)'}`,
    `Prior Review History:\n${historyLines}`,
    '',
    'Evaluate whether the draft comment aligns with ALL three numeric scores and reflects the employee trajectory:',
    '- If any dimension is <= 2 and unaddressed in the draft, mark alignmentStatus="score_comment_gap".',
    '- If the draft is empty or generic (e.g., "good job" with no concrete evidence or next step), mark alignmentStatus="too_vague".',
    '- Otherwise mark alignmentStatus="aligned" and offer a sharper, grounded refinement.',
    'Keep suggestedComment concise (2-3 sentences), factual, respectful, and specific to cold-chain operations.',
  ].join('\n');
}

export async function coachManagerFeedback(params: {
  employee: Omit<EmployeeProfile, 'passcode'>;
  month: string;
  scores: { output_quality: number; attendance: number; teamwork: number };
  draftComment: string;
  history: MonthlyReview[];
}): Promise<CoachFeedbackResult> {
  const { data, providerLabel } = await runStructuredPrompt({
    systemInstruction:
      'You are an operations HR coach helping a cold-chain logistics manager write clear, fair, score-aligned monthly check-in feedback. Never invent facts not present in the history or draft.',
    userPrompt: buildCoachPrompt(params),
    jsonSchema: coachJsonSchema,
    zodSchema: coachResponseSchema,
  });

  return {
    ...data,
    provider: providerLabel,
  };
}

export async function generateEmployeeTrajectoryBrief(params: {
  employee: Omit<EmployeeProfile, 'passcode'>;
  history: MonthlyReview[];
}): Promise<EmployeeTrajectoryBrief> {
  const sorted = [...params.history].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );

  const timelineText = sorted
    .map(
      (r) =>
        `- ${r.review_month}: Output=${r.output_quality}/5, Attendance=${r.attendance}/5, Teamwork=${r.teamwork}/5 (Overall ${r.overall_score}) | Manager comment: "${r.comment}"`
    )
    .join('\n');

  const prompt = [
    `Employee: ${params.employee.name} (${params.employee.title}, ${params.employee.department})`,
    `Chronological Monthly Reviews:\n${timelineText}`,
    '',
    'Synthesize this employee timeline into a supportive, actionable personal growth brief.',
    'Cite exact observed patterns from their scores and manager notes without fabricating achievements.',
  ].join('\n');

  const { data, providerLabel } = await runStructuredPrompt({
    systemInstruction:
      'You are a practical career growth advisor summarizing a Crystal Group employee performance check-in timeline into clear strengths and concrete next-month habits.',
    userPrompt: prompt,
    jsonSchema: employeeBriefJsonSchema,
    zodSchema: employeeBriefSchema,
  });

  return {
    ...data,
    provider: providerLabel,
  };
}

export async function generateTeamPulse(params: {
  month: string;
  employees: Array<Omit<EmployeeProfile, 'passcode'>>;
  allReviews: MonthlyReview[];
}): Promise<TeamPulseResult> {
  const empById = new Map(params.employees.map((e) => [e.id, e]));
  const relevantReviews = params.allReviews.filter(
    (r) => r.review_month <= params.month
  );

  const perEmployeeLines = params.employees
    .map((emp) => {
      const empRevs = relevantReviews
        .filter((r) => r.employee_id === emp.id)
        .sort((a, b) => b.review_month.localeCompare(a.review_month))
        .slice(0, 3);
      if (empRevs.length === 0) {
        return `- ${emp.id} | ${emp.name} (${emp.department}): No reviews recorded`;
      }
      const series = empRevs
        .map((r) => {
          const snippet =
            r.comment.length > 90 ? `${r.comment.slice(0, 87)}...` : r.comment;
          return `${r.review_month}: O=${r.output_quality}/A=${r.attendance}/T=${r.teamwork} (${r.overall_score}) "${snippet}"`;
        })
        .join(' ; ');
      return `- ${emp.id} | ${emp.name} (${emp.department}): ${series}`;
    })
    .join('\n');

  const monthCount = relevantReviews.filter(
    (r) => r.review_month === params.month
  ).length;

  const prompt = [
    `Target Month: ${formatMonthLabel(params.month)} (${params.month})`,
    `Check-in Coverage: ${monthCount} of ${params.employees.length} employees reviewed for ${params.month}.`,
    `20-Employee Multi-Month Snapshot (most recent first):\n${perEmployeeLines}`,
    '',
    'Produce a concise Team Pulse for the Operations Manager:',
    '- Highlight up to 4 employees needing proactive manager attention (score <= 2 or multi-month decline). Use exact employeeId and employeeName.',
    '- Highlight up to 3 top-momentum or consistently benchmark performers. Use exact employeeId and employeeName.',
    '- Summarize 2 to 4 department-wide operational themes.',
  ].join('\n');

  const { data, providerLabel } = await runStructuredPrompt({
    systemInstruction:
      'You are an operations workforce analyst reviewing Crystal Group cold-chain team check-in data. Only reference employees and scores present in the snapshot.',
    userPrompt: prompt,
    jsonSchema: teamPulseJsonSchema,
    zodSchema: teamPulseSchema,
  });

  // Normalize employee names/IDs to match the canonical roster
  const safeAttention = data.attentionSignals.map((item) => {
    const matched = empById.get(item.employeeId);
    return matched
      ? { ...item, employeeName: matched.name }
      : item;
  });

  const safeMomentum = data.topMomentum.map((item) => {
    const matched = empById.get(item.employeeId);
    return matched
      ? { ...item, employeeName: matched.name }
      : item;
  });

  return {
    month: params.month,
    executiveSummary: data.executiveSummary,
    attentionSignals: safeAttention,
    topMomentum: safeMomentum,
    departmentThemes: data.departmentThemes,
    provider: providerLabel,
  };
}
