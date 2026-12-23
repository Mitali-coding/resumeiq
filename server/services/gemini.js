const { GoogleGenAI } = require('@google/genai');
const { AppError } = require('../middleware/errorHandler');

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

let aiClient = null;

/**
 * Lazily initializes and returns the Google Gemini client.
 */
const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new AppError(
      'AI service is not configured. Please set a valid GEMINI_API_KEY in the server environment.',
      503
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
};

/**
 * Strips markdown code fences and parses a strict JSON object from Gemini output.
 */
const parseJSONResponse = (text) => {
  if (!text || typeof text !== 'string') {
    throw new Error('Empty response received from Gemini.');
  }

  let cleaned = text.trim();

  // Remove ```json ... ``` or ``` ... ``` fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: extract the outermost JSON object
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Gemini output did not contain valid JSON.');
  }
};

/**
 * Calls Gemini and enforces valid JSON output with automatic retry on parse failure.
 * @param {string} prompt
 * @param {object} [options]
 * @param {number} [options.maxRetries=2]
 * @param {number} [options.temperature=0.2]
 */
const generateJSON = async (prompt, { maxRetries = 2, temperature = 0.2 } = {}) => {
  const client = getClient();
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      const effectivePrompt =
        attempt === 1
          ? prompt
          : `${prompt}\n\nIMPORTANT: Your previous response could not be parsed as JSON. Return ONLY raw valid JSON with no markdown, no code fences, and no extra commentary.`;

      const response = await client.models.generateContent({
        model,
        contents: effectivePrompt,
        config: {
          temperature,
          responseMimeType: 'application/json',
        },
      });

      const rawOutput = response?.text || '';
      return parseJSONResponse(rawOutput);
    } catch (err) {
      lastError = err;
      const msg = err?.message || '';
      if (err instanceof AppError) throw err;
      if (/API_KEY_INVALID|permission|quota|429|401|403/i.test(msg)) {
        break;
      }
    }
  }

  const errMsg = lastError?.message || 'Unknown AI error';
  if (/429|quota|rate/i.test(errMsg)) {
    throw new AppError('AI rate limit exceeded. Please try again in a minute.', 429);
  }
  if (/API_KEY_INVALID|401|403/i.test(errMsg)) {
    throw new AppError('AI authentication failed. Please check GEMINI_API_KEY configuration.', 503);
  }

  throw new AppError(
    'Failed to process resume with AI right now. Please try again shortly.',
    502,
    process.env.NODE_ENV === 'development' ? errMsg : null
  );
};

const toStringSafe = (val) => (typeof val === 'string' ? val.trim() : '');
const toStringArraySafe = (arr) =>
  Array.isArray(arr) ? arr.map((item) => toStringSafe(item)).filter(Boolean) : [];

/**
 * Ensures the parsed resume object strictly matches the Resume.parsedData schema.
 */
const normalizeParsedData = (data = {}) => ({
  name: toStringSafe(data.name),
  email: toStringSafe(data.email),
  phone: toStringSafe(data.phone),
  location: toStringSafe(data.location),
  links: toStringArraySafe(data.links),
  summary: toStringSafe(data.summary),
  skills: toStringArraySafe(data.skills),
  education: Array.isArray(data.education)
    ? data.education.map((edu) => ({
        institution: toStringSafe(edu?.institution),
        degree: toStringSafe(edu?.degree),
        field: toStringSafe(edu?.field),
        startDate: toStringSafe(edu?.startDate),
        endDate: toStringSafe(edu?.endDate),
        gpa: toStringSafe(edu?.gpa),
      }))
    : [],
  experience: Array.isArray(data.experience)
    ? data.experience.map((exp) => ({
        company: toStringSafe(exp?.company),
        role: toStringSafe(exp?.role),
        location: toStringSafe(exp?.location),
        startDate: toStringSafe(exp?.startDate),
        endDate: toStringSafe(exp?.endDate),
        highlights: toStringArraySafe(exp?.highlights),
      }))
    : [],
  projects: Array.isArray(data.projects)
    ? data.projects.map((proj) => ({
        name: toStringSafe(proj?.name),
        description: toStringSafe(proj?.description),
        technologies: toStringArraySafe(proj?.technologies),
        link: toStringSafe(proj?.link),
      }))
    : [],
  certifications: toStringArraySafe(data.certifications),
});

/**
 * Parses raw resume text into structured JSON using Google Gemini Flash.
 * @param {string} rawText
 * @returns {Promise<object>} Normalized parsedData object
 */
const parseResumeText = async (rawText) => {
  const truncatedText = rawText.slice(0, 25000);

  const prompt = `You are an expert resume parser. Extract structured information from the resume text below and return ONLY a valid JSON object matching this exact schema (no markdown, no explanation):

{
  "name": "string (full name, empty string if missing)",
  "email": "string",
  "phone": "string",
  "location": "string",
  "links": ["string (LinkedIn, GitHub, portfolio URLs)"],
  "summary": "string (professional summary or objective)",
  "skills": ["string (technical and soft skills, deduplicated)"],
  "education": [
    {
      "institution": "string",
      "degree": "string",
      "field": "string",
      "startDate": "string",
      "endDate": "string",
      "gpa": "string"
    }
  ],
  "experience": [
    {
      "company": "string",
      "role": "string",
      "location": "string",
      "startDate": "string",
      "endDate": "string",
      "highlights": ["string (bullet points)"]
    }
  ],
  "projects": [
    {
      "name": "string",
      "description": "string",
      "technologies": ["string"],
      "link": "string"
    }
  ],
  "certifications": ["string"]
}

Rules:
- Do NOT fabricate information that is not present in the resume text.
- Use empty strings "" or empty arrays [] for missing fields.
- Keep skills concise and properly capitalized (e.g., "React", "Node.js", "MongoDB").

Resume Text:
"""
${truncatedText}
"""`;

  const parsed = await generateJSON(prompt, { maxRetries: 2, temperature: 0.1 });
  return normalizeParsedData(parsed);
};

const clampScore = (val) => {
  const num = Number(val);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
};

/**
 * Compares a parsed resume against a job description and returns
 * match score, skill gap, improvement suggestions, keywords, and section scores.
 */
const analyzeResumeMatch = async ({ parsedData, rawText, jobTitle = '', jobDescription }) => {
  const resumeSnapshot = JSON.stringify(parsedData).slice(0, 12000);
  const textSnippet = (rawText || '').slice(0, 8000);
  const jdSnippet = (jobDescription || '').slice(0, 10000);

  const prompt = `You are a senior technical recruiter and ATS specialist. Evaluate how well the candidate's resume matches the job description. Return ONLY valid JSON matching this exact schema (no markdown, no explanation):

{
  "matchScore": 0,
  "matchedSkills": ["string"],
  "missingSkills": ["string"],
  "suggestions": [
    {
      "title": "string (short actionable title)",
      "description": "string (specific advice tied to the resume and JD)",
      "priority": "high | medium | low"
    }
  ],
  "keywordSuggestions": ["string (important ATS keywords from the JD missing or weak in the resume)"],
  "sectionScores": {
    "summary": 0,
    "skills": 0,
    "experience": 0,
    "education": 0,
    "projects": 0
  },
  "overallFeedback": "string (2-3 sentence executive summary of fit)"
}

Rules:
- All scores must be integers from 0 to 100.
- Be realistic and fair: strong matches score 75-95, partial matches 45-74, weak matches below 45.
- Provide 4 to 6 concrete, prioritized suggestions.
- Provide 5 to 12 keyword suggestions.
- Base matchedSkills and missingSkills strictly on the resume vs job description.

Target Job Title: ${jobTitle || 'Not specified'}

Job Description:
"""
${jdSnippet}
"""

Parsed Resume Data:
${resumeSnapshot}

Additional Raw Resume Excerpt:
"""
${textSnippet}
"""`;

  const raw = await generateJSON(prompt, { maxRetries: 2, temperature: 0.2 });

  const allowedPriorities = new Set(['high', 'medium', 'low']);
  const suggestions = Array.isArray(raw.suggestions)
    ? raw.suggestions
        .filter((s) => s && (s.title || s.description))
        .map((s) => ({
          title: toStringSafe(s.title) || 'Improvement Suggestion',
          description: toStringSafe(s.description) || toStringSafe(s.title),
          priority: allowedPriorities.has(s.priority) ? s.priority : 'medium',
        }))
    : [];

  return {
    matchScore: clampScore(raw.matchScore),
    matchedSkills: toStringArraySafe(raw.matchedSkills),
    missingSkills: toStringArraySafe(raw.missingSkills),
    suggestions,
    keywordSuggestions: toStringArraySafe(raw.keywordSuggestions),
    sectionScores: {
      summary: clampScore(raw.sectionScores?.summary),
      skills: clampScore(raw.sectionScores?.skills),
      experience: clampScore(raw.sectionScores?.experience),
      education: clampScore(raw.sectionScores?.education),
      projects: clampScore(raw.sectionScores?.projects),
    },
    overallFeedback: toStringSafe(raw.overallFeedback),
  };
};

/**
 * Rewrites a weak resume bullet point into 3 stronger, metric-driven alternatives.
 */
const improveBulletPoint = async ({ bullet, role = '', context = '' }) => {
  const prompt = `You are an expert executive resume writer. Rewrite the following resume bullet point into 3 stronger, action-verb-led, metric-driven versions suitable for top-tier tech/business resumes. Return ONLY valid JSON matching this exact schema (no markdown, no explanation):

{
  "original": "string",
  "improvements": [
    {
      "rewritten": "string (strong bullet with realistic placeholders like [X]% only where exact metrics are unknown)",
      "focus": "string (e.g., Impact & Metrics | Leadership | Technical Depth)",
      "whyItWorks": "string (brief 1-sentence explanation)"
    }
  ]
}

Rules:
- Return exactly 3 distinct improvements.
- Start each rewritten bullet with a strong action verb.
- Avoid fluff and clichés.

Weak Bullet Point: "${bullet.slice(0, 1000)}"
Target Role: "${role.slice(0, 150) || 'General'}"
Extra Context: "${context.slice(0, 500) || 'None'}"`;

  const raw = await generateJSON(prompt, { maxRetries: 2, temperature: 0.45 });

  const improvements = Array.isArray(raw.improvements)
    ? raw.improvements
        .filter((item) => item && item.rewritten)
        .slice(0, 3)
        .map((item) => ({
          rewritten: toStringSafe(item.rewritten),
          focus: toStringSafe(item.focus) || 'Impact',
          whyItWorks: toStringSafe(item.whyItWorks),
        }))
    : [];

  if (improvements.length === 0) {
    throw new AppError('Could not generate bullet improvements. Please try again.', 502);
  }

  return {
    original: bullet,
    improvements,
  };
};

/**
 * Evaluates a resume for ATS (Applicant Tracking System) friendliness.
 */
const checkATSFriendliness = async ({ parsedData, rawText, jobDescription = '' }) => {
  const resumeSnapshot = JSON.stringify(parsedData).slice(0, 12000);
  const textSnippet = (rawText || '').slice(0, 8000);
  const jdSnippet = (jobDescription || '').slice(0, 5000);

  const prompt = `You are an ATS (Applicant Tracking System) auditor. Analyze the resume for ATS-friendliness, formatting cues, section completeness, quantified metrics, length, action verbs, and keyword coverage. Return ONLY valid JSON matching this exact schema (no markdown, no explanation):

{
  "score": 0,
  "summary": "string (2 sentence overview of ATS readiness)",
  "issues": [
    {
      "category": "string (e.g., Missing Section | Metrics | Keywords | Length | Contact Info | Action Verbs)",
      "severity": "critical | warning | info",
      "message": "string (what the issue is)",
      "fix": "string (how to fix it)"
    }
  ]
}

Rules:
- Score must be an integer between 0 and 100.
- List 3 to 8 honest, actionable issues ordered by severity (critical first).

Parsed Resume Data:
${resumeSnapshot}

Raw Resume Text Excerpt (approx word count: ${(rawText || '').split(/\s+/).filter(Boolean).length}):
"""
${textSnippet}
"""

${jdSnippet ? `Optional Target Job Description:\n"""\n${jdSnippet}\n"""` : ''}`;

  const raw = await generateJSON(prompt, { maxRetries: 2, temperature: 0.2 });

  const allowedSeverities = new Set(['critical', 'warning', 'info']);
  const issues = Array.isArray(raw.issues)
    ? raw.issues
        .filter((i) => i && i.message)
        .map((i) => ({
          category: toStringSafe(i.category) || 'General',
          severity: allowedSeverities.has(i.severity) ? i.severity : 'warning',
          message: toStringSafe(i.message),
          fix: toStringSafe(i.fix),
        }))
    : [];

  return {
    score: clampScore(raw.score),
    summary: toStringSafe(raw.summary),
    issues,
    checkedAt: new Date(),
  };
};

module.exports = {
  generateJSON,
  parseJSONResponse,
  parseResumeText,
  normalizeParsedData,
  analyzeResumeMatch,
  improveBulletPoint,
  checkATSFriendliness,
};
