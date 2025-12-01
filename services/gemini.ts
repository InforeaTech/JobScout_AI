
import { GoogleGenAI } from "@google/genai";
import { ResearchMode, ResearchResult, JobFilters } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const COMPANY_PROMPT_TEMPLATE = (company: string) => `
You are an expert corporate researcher. Conduct a deep-dive research on the company "${company}".
Use the Google Search tool to find the most recent and accurate information.

Format the output strictly in Markdown with the following Level 2 (##) headers:
1. ## Executive Summary
2. ## Recent News & Developments (Last 6 months)
3. ## Culture, Values & Benefits
4. ## Products & Services
5. ## Competitors & Market Position

Ensure the tone is professional and analytical. Focus on factual, up-to-date information.
`;

const JOB_PROMPT_TEMPLATE = (role: string) => `
You are an expert career coach and recruiter. Analyze the job role "${role}".
If a specific company was mentioned in the query, contextualize it for that company. Otherwise, provide a general industry analysis.
Use the Google Search tool to find current salary trends and market demands.

Format the output strictly in Markdown with the following Level 2 (##) headers:
1. ## Role Overview
2. ## Key Responsibilities & Skills
3. ## Salary Trends & Market Demand
4. ## Interview Preparation (Common Questions)
5. ## Career Growth Path

Provide actionable advice for a candidate applying for this role.
`;

const JOB_SEARCH_PROMPT_TEMPLATE = (query: string, filters?: JobFilters) => {
  let searchModifier = "";
  if (filters?.datePosted === 'today') searchModifier = "posted within the last 24 hours";
  else if (filters?.datePosted === '3days') searchModifier = "posted within the last 3 days";
  else if (filters?.datePosted === 'week') searchModifier = "posted within the last 7 days";
  else if (filters?.datePosted === 'month') searchModifier = "posted within the last 30 days";
  
  const isSortByDate = filters?.sortBy === 'date';

  const sortInstruction = isSortByDate 
    ? `CRITICAL INSTRUCTION: You MUST sort the list of jobs chronologically.
       The first result MUST be the most recently posted job (e.g. "Just now", "1 hour ago", "Today").
       The last result should be the oldest.
       Strictly adhere to this order.` 
    : "Prioritize the most relevant jobs based on the query and skills required.";

  return `
You are a high-precision recruitment specialist. Search for active, real-time job listings matching: "${query}".
${searchModifier ? `CONSTRAINT: Only include jobs ${searchModifier}.` : ''}

Use Google Search to find current open positions at specific companies or through reputable agencies. 
${sortInstruction}

Output Requirements:
1. Find 15-20 specific, high-quality job opportunities.
2. Format each job opportunity strictly as a separate Level 2 (##) Markdown header section.
3. The Header format must be exactly: ## [Job Title] at [Company Name]

For each section, strictly provide the following details in bullet points:
* **Hiring Type**: Specify if it is a "Direct Employer" or "Recruitment Agency".
* **Location**: City, State (or Remote).
* **Salary**: Provide the salary range if available (e.g., "$120k - $150k" or "Not Disclosed").
* **Posted**: Approximate time since posting (e.g., "2 hours ago", "Yesterday"). BE ACCURATE.
* **Details**: A brief 1-2 sentence summary of the role or team.
* **Link**: Include a direct markdown link [Apply Here](url) if found, or name the source (e.g., "via LinkedIn").

Do not include a general summary at the start. Start directly with the first job listing.
`;
};

export const conductResearch = async (
  query: string,
  mode: ResearchMode,
  filters?: JobFilters
): Promise<ResearchResult> => {
  try {
    const modelId = "gemini-2.5-flash"; // Using flash for speed and search capability
    
    let prompt;
    let type: 'company' | 'job' | 'job_search';

    switch (mode) {
      case ResearchMode.COMPANY:
        prompt = COMPANY_PROMPT_TEMPLATE(query);
        type = 'company';
        break;
      case ResearchMode.JOB:
        prompt = JOB_PROMPT_TEMPLATE(query);
        type = 'job';
        break;
      case ResearchMode.JOB_SEARCH:
        prompt = JOB_SEARCH_PROMPT_TEMPLATE(query, filters);
        type = 'job_search';
        break;
      default:
        prompt = COMPANY_PROMPT_TEMPLATE(query);
        type = 'company';
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // Note: responseMimeType is NOT allowed with googleSearch
      },
    });

    const text = response.text || "No detailed information could be generated.";
    
    // Extract grounding sources
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks
      .filter((c: any) => c.web)
      .map((c: any) => ({
        title: c.web.title || "Source",
        url: c.web.uri,
      }));

    // Deduplicate sources based on URL
    const uniqueSources = Array.from(
      new Map(sources.map((s: any) => [s.url, s])).values()
    ) as { title: string; url: string }[];

    return {
      markdown: text,
      sources: uniqueSources,
      type: type
    };
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to conduct research.");
  }
};
