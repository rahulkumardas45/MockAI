import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { PromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";
import { generateAIContent } from "./GeminiAIModal.js";

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";

/**
 * Clean and normalize raw text strings
 */
export function normalizeText(text) {
  if (!text) return "";
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * In-Memory Vector Store implementation with Cosine Similarity Matching
 */
export class LangChainMemoryVectorStore {
  constructor(embeddings) {
    this.embeddings = embeddings;
    this.vectors = []; // { doc, embedding }
  }

  static async fromDocuments(docs, embeddings) {
    const store = new LangChainMemoryVectorStore(embeddings);
    const contents = docs.map((d) => d.pageContent);
    const docEmbeddings = await embeddings.embedDocuments(contents);

    for (let i = 0; i < docs.length; i++) {
      store.vectors.push({
        doc: docs[i],
        embedding: docEmbeddings[i],
      });
    }
    return store;
  }

  // Calculate Cosine Similarity between vector A and vector B
  cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator === 0 ? 0 : dotProduct / denominator;
  }

  // Retrieve top-k semantic matches for a query string
  async similaritySearch(query, k = 4) {
    const queryEmbedding = await this.embeddings.embedQuery(query);
    const scored = this.vectors.map((item) => ({
      doc: item.doc,
      score: this.cosineSimilarity(queryEmbedding, item.embedding),
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, k);
  }
}

/**
 * Extract technical keywords from Job Description for fast reference
 */
export function extractJobKeywords(jobDescription) {
  const normalized = normalizeText(jobDescription);
  const commonTech = [
    "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express", "Python", "Django", "FastAPI",
    "Java", "Spring Boot", "C++", "C#", ".NET", "Go", "Golang", "Rust", "PHP", "Laravel",
    "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch", "GraphQL", "REST API",
    "AWS", "Azure", "GCP", "Docker", "Kubernetes", "CI/CD", "Terraform", "Git", "GitHub", "GitLab",
    "Tailwind CSS", "Redux", "HTML5", "CSS3", "Webpack", "Vite", "Microservices", "Kafka",
    "Machine Learning", "Deep Learning", "LLM", "NLP", "PyTorch", "TensorFlow", "Pandas", "Scikit-Learn",
    "Agile", "Scrum", "Jira", "System Design", "Unit Testing", "Jest", "Cypress", "Linux"
  ];

  const foundInJd = [];
  for (const tech of commonTech) {
    const regex = new RegExp(`\\b${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(normalized)) {
      foundInJd.push(tech);
    }
  }

  return {
    detectedKeywords: foundInJd,
    rawJd: normalized,
  };
}

/**
 * End-to-End LangChain RAG Resume & ATS Analyzer
 */
export async function analyzeResumeWithRAG({ resumeText, jobTitle, jobDescription }) {
  const normalizedResume = normalizeText(resumeText);
  const jdData = extractJobKeywords(jobDescription);

  let retrievedContext = "";
  let semanticMatches = [];

  // ==========================================
  // RAG STEP 1: Document Chunking (LangChain)
  // ==========================================
  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 350,
    chunkOverlap: 60,
  });

  const resumeDocs = await textSplitter.createDocuments(
    [normalizedResume],
    [{ title: jobTitle || "Software Engineer", type: "resume" }]
  );

  // ==========================================
  // RAG STEP 2 & 3: Embeddings & Vector Store
  // ==========================================
  try {
    const embeddings = new GoogleGenerativeAIEmbeddings({
      model: "gemini-embedding-001",
      apiKey: apiKey,
    });

    const vectorStore = await LangChainMemoryVectorStore.fromDocuments(resumeDocs, embeddings);

    // ==========================================
    // RAG STEP 4: Semantic Similarity Retrieval
    // ==========================================
    semanticMatches = await vectorStore.similaritySearch(jdData.rawJd, 5);
    retrievedContext = semanticMatches
      .map((item, idx) => `[Relevant Chunk #${idx + 1} - Similarity: ${(item.score * 100).toFixed(1)}%]:\n${item.doc.pageContent}`)
      .join("\n\n---\n\n");
  } catch (vectorErr) {
    console.warn("Vector Store RAG fallback to direct chunks:", vectorErr?.message || vectorErr);
    retrievedContext = resumeDocs.slice(0, 6).map((d) => d.pageContent).join("\n\n---\n\n");
  }

  // ==========================================
  // RAG STEP 5: Augmented Generation (LCEL Chain)
  // ==========================================
  const ragPromptTemplate = PromptTemplate.fromTemplate(`You are a Principal Technical Recruiter and ATS (Applicant Tracking System) Algorithm Expert.

Analyze the candidate's resume against the target Job Description using a rigorous semantic RAG matching framework.

### TARGET ROLE:
Title: "{jobTitle}"
Job Description:
"""
{jobDescription}
"""

### RETRIEVED SEMANTIC RESUME CHUNKS (Top Vector Matches):
{retrievedContext}

### CANDIDATE FULL RESUME TEXT:
"""
{fullResume}
"""

---
### EVALUATION CRITERIA:
1. **ATS Score (0-100)**: Calculate an objective compatibility score based on keyword match density, experience depth, skill alignment, and measurable accomplishments.
2. **Keyword Match Matrix**: Identify which critical skills from the JD are present in the resume (with context) and which are completely missing.
3. **Bullet Point Rewriter**: Find 2-3 weak or vague bullet points in the resume and rewrite them using the STAR method, strong action verbs, and quantified metrics.
4. **ATS Compliance Checklist**: Verify formatting (standard headings, contact info, length, readability).
5. **Actionable Recommendations**: Clear, specific steps to increase candidate interview callbacks.

---
### REQUIRED OUTPUT FORMAT:
Return strictly a valid JSON object with NO markdown formatting around it (or clean markdown JSON), following this exact schema:

{{
  "ats_score": 82,
  "match_tier": "Strong Match",
  "score_breakdown": {{
    "keyword_match": 85,
    "experience_relevance": 80,
    "skills_alignment": 88,
    "ats_formatting_score": 90,
    "quantified_impact_score": 70
  }},
  "executive_summary": "Comprehensive evaluation summary of the candidate's fit.",
  "matched_keywords": [
    {{ "name": "React", "category": "Hard Skill", "frequency": 4 }}
  ],
  "missing_keywords": [
    {{ "name": "Docker", "category": "Tool", "priority": "High", "suggestion": "Highlight containerization in project descriptions." }}
  ],
  "strengths": [
    "Strong demonstrated experience in full stack JavaScript.",
    "Clear project architecture descriptions."
  ],
  "critical_gaps": [
    "Lacks explicit mentions of CI/CD pipelines.",
    "Could quantify project achievements with more metrics."
  ],
  "bullet_point_improvements": [
    {{
      "original": "Worked on web applications using React and Node.",
      "improved": "Architected and delivered 4 high-traffic web applications using React and Node.js, improving page load speed by 35% for 50K+ MAU.",
      "reason": "Includes quantifiable metrics, action verbs, and business impact."
    }}
  ],
  "section_feedback": {{
    "summary": "Tailor the summary to mention the specific target role.",
    "skills": "Organize skills into categories (Languages, Frameworks, Cloud, Databases).",
    "experience": "Add more metric-driven accomplishments using the STAR technique.",
    "formatting": "Standard headers and clean hierarchy detected."
  }},
  "ats_compliance_checklist": [
    {{ "check": "Standard Section Headings", "passed": true, "tip": "Use clear headers like Experience, Skills, Education" }},
    {{ "check": "Contact Details & Links", "passed": true, "tip": "Include LinkedIn, GitHub, Email, Phone" }},
    {{ "check": "Quantified Metrics (%, $, Numbers)", "passed": false, "tip": "Add measurable outcomes to your projects" }},
    {{ "check": "Job Title Alignment", "passed": true, "tip": "Mirror target job title in resume profile" }},
    {{ "check": "ATS-Friendly Layout", "passed": true, "tip": "Avoid multi-column graphics and complex tables" }}
  ],
  "ats_tips": [
    "Use standard sans-serif fonts and clear section titles.",
    "Mirror 70%+ of the core technical keywords in the JD within context.",
    "Quantify at least 3 bullet points with percentages or numerical impact."
  ]
}}`);

  let responseText = "";

  try {
    const chatModel = new ChatGoogleGenerativeAI({
      model: "gemini-2.5-flash",
      apiKey: apiKey,
      temperature: 0.2,
    });

    const chain = RunnableSequence.from([
      ragPromptTemplate,
      chatModel,
      new StringOutputParser(),
    ]);

    responseText = await chain.invoke({
      jobTitle: jobTitle || "Software Engineer",
      jobDescription: jdData.rawJd,
      retrievedContext: retrievedContext,
      fullResume: normalizedResume,
    });
  } catch (langchainErr) {
    console.warn("LangChain Chat model error, falling back to GeminiAIModal:", langchainErr?.message || langchainErr);
    const fallbackPrompt = await ragPromptTemplate.format({
      jobTitle: jobTitle || "Software Engineer",
      jobDescription: jdData.rawJd,
      retrievedContext: retrievedContext,
      fullResume: normalizedResume,
    });

    responseText = await generateAIContent(fallbackPrompt, {
      temperature: 0.2,
      responseMimeType: "application/json",
    });
  }

  // Parse JSON response
  const cleaned = responseText.replace(/```json\n?|```/g, "").trim();
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch (innerErr) {
        throw new Error("Failed to parse AI ATS evaluation response: " + innerErr.message);
      }
    } else {
      throw new Error("Failed to parse AI ATS evaluation response.");
    }
  }

  // Safety fallback defaults
  if (typeof parsed.ats_score !== "number") {
    parsed.ats_score = 75;
  }
  if (!parsed.match_tier) {
    parsed.match_tier =
      parsed.ats_score >= 80
        ? "Top Tier Match"
        : parsed.ats_score >= 65
        ? "Strong Match"
        : parsed.ats_score >= 45
        ? "Moderate Match"
        : "Needs Optimization";
  }
  if (!parsed.score_breakdown) {
    parsed.score_breakdown = {
      keyword_match: parsed.ats_score,
      experience_relevance: Math.max(50, parsed.ats_score - 5),
      skills_alignment: parsed.ats_score,
      ats_formatting_score: 85,
      quantified_impact_score: 70,
    };
  }

  return parsed;
}
