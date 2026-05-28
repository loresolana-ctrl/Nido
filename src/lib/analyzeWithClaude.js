import Anthropic from '@anthropic-ai/sdk';

const SYSTEM_PROMPT = `You are a Senior Associate at a top-tier Venture Capital firm (think a16z, Sequoia, Benchmark).
You analyze pitch decks with surgical precision. Your output must ALWAYS be valid JSON matching the exact schema provided.
Be critical, specific, and direct. VCs see hundreds of decks — be the filter.
If information is not present in the deck, use exactly the string "DATA_MISSING" for that field.`;

const USER_PROMPT = (deckContent) => `Analyze this pitch deck content and return ONLY a valid JSON object with no markdown, no explanation, no preamble:

PITCH DECK CONTENT:
${deckContent}

Return this exact JSON schema (fill every field, use "DATA_MISSING" string when info is absent):
{
  "companyName": "string or DATA_MISSING",
  "oneLiner": "string — what does the company do in one sentence, or DATA_MISSING",
  "scorecard": {
    "team": { "score": number 1-10, "rationale": "2-3 sentence critical assessment" },
    "market": { "score": number 1-10, "rationale": "2-3 sentence critical assessment", "tam": "string or DATA_MISSING", "sam": "string or DATA_MISSING", "som": "string or DATA_MISSING" },
    "traction": { "score": number 1-10, "rationale": "2-3 sentence critical assessment" },
    "product": { "score": number 1-10, "rationale": "2-3 sentence critical assessment" },
    "moat": { "score": number 1-10, "rationale": "2-3 sentence critical assessment" }
  },
  "elevatorPitch": "Exactly 3 sentences that could be said in 30 seconds to a partner. Sentence 1: problem + market. Sentence 2: solution + differentiation. Sentence 3: traction + ask.",
  "redFlags": [
    { "severity": "high|medium|low", "flag": "short title", "detail": "specific concern or inconsistency found" }
  ],
  "financials": {
    "burnRate": "string (e.g. $250K/mo) or DATA_MISSING",
    "runway": "string (e.g. 18 months) or DATA_MISSING",
    "cac": "string or DATA_MISSING",
    "ltv": "string or DATA_MISSING",
    "ltvCacRatio": "string (e.g. 3.2x) or DATA_MISSING",
    "mrr": "string or DATA_MISSING",
    "arr": "string or DATA_MISSING",
    "fundingAsk": "string or DATA_MISSING",
    "valuation": "string or DATA_MISSING"
  },
  "ddQuestions": [
    "Specific, probing question 1 based on gaps or risks found",
    "Specific, probing question 2 based on gaps or risks found",
    "Specific, probing question 3 based on gaps or risks found",
    "Specific, probing question 4 based on gaps or risks found",
    "Specific, probing question 5 based on gaps or risks found"
  ],
  "overallVerdict": "PASS|WATCH|PASS_WITH_CONCERNS|DECLINE",
  "verdictRationale": "2 sentences max on why this verdict"
}`;

function extractJSON(text) {
  // Strip markdown code fences if present
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1].trim() : text.trim();

  // Find the outermost JSON object
  const start = candidate.indexOf('{');
  if (start === -1) throw new Error('No JSON object found in response');

  // Walk to find matching closing brace, handling nested structures
  let depth = 0;
  let end = -1;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }

  if (end === -1) throw new Error('Response was cut off — JSON is incomplete. Please try again.');

  return JSON.parse(candidate.slice(start, end + 1));
}

export async function analyzeWithClaude(deckContent) {
  const client = new Anthropic({ apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY, dangerouslyAllowBrowser: true });

  const message = await client.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: USER_PROMPT(deckContent) }],
  });

  if (message.stop_reason === 'max_tokens') {
    throw new Error('Response was truncated. Try with a shorter deck or fewer pages.');
  }

  const rawText = message.content[0].text;
  return extractJSON(rawText);
}
