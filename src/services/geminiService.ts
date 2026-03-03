import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ResumeAnalysis {
  skills: { name: string; level: "Beginner" | "Intermediate" | "Advanced" }[];
  missingSkills: string[];
  projectComplexity: "Academic level" | "Intermediate real-world" | "Production-level";
  backendSystemDesignExposure: boolean;
  resumeStrengthScore: number;
  improvementSuggestions: string[];
  summary: string;
}

export interface GitHubAnalysis {
  diversity: string;
  depth: string;
  maturity: string;
  score: number;
  insights: string[];
}

export interface DSAQuestion {
  id: number;
  topic: string;
  question: string;
}

export interface InterviewQuestion {
  type: "Technical" | "Project" | "HR";
  question: string;
}

export interface FinalReport {
  readinessScore: number;
  category: string;
  explanation: string;
  radarData: { subject: string; A: number; fullMark: number }[];
  weaknesses: string[];
  strongestAdvantage: string;
  hiringRiskFactors: string[];
  roadmap: string;
}

export const analyzeResume = async (text: string): Promise<ResumeAnalysis> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are an AI Career Intelligence System.

Analyze the following resume content:

${text}

Perform the following analysis:

1. Extract all technical skills.
2. Categorize each skill level as:
   - Beginner
   - Intermediate
   - Advanced
3. Evaluate project complexity:
   - Academic level
   - Intermediate real-world
   - Production-level
4. Identify missing industry-relevant skills for software/product companies.
5. Detect if backend/system design exposure is present.
6. Provide a Resume Strength Score (0–100).
7. Provide 3 actionable improvement suggestions.

Return the result in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                level: { type: Type.STRING, enum: ["Beginner", "Intermediate", "Advanced"] }
              },
              required: ["name", "level"]
            }
          },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          projectComplexity: { type: Type.STRING, enum: ["Academic level", "Intermediate real-world", "Production-level"] },
          backendSystemDesignExposure: { type: Type.BOOLEAN },
          resumeStrengthScore: { type: Type.NUMBER },
          improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING }
        },
        required: ["skills", "missingSkills", "projectComplexity", "backendSystemDesignExposure", "resumeStrengthScore", "improvementSuggestions", "summary"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const analyzeGitHub = async (data: { link: string; repos: number; languages: string; bestProjectDescription?: string }): Promise<GitHubAnalysis> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following GitHub profile summary:
    Link: ${data.link}
    Repo Count: ${data.repos}
    Main Languages: ${data.languages}
    Best Project Description: ${data.bestProjectDescription || "Not provided"}
    
    Evaluate skill diversity, project depth, detect lack of backend/system design/advanced topics, and provide a maturity level. Also provide a numerical GitHub Skill Strength Score (0-100) based on the quality and quantity of work. Return in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          diversity: { type: Type.STRING },
          depth: { type: Type.STRING },
          maturity: { type: Type.STRING },
          score: { type: Type.NUMBER },
          insights: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["diversity", "depth", "maturity", "score", "insights"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const generateDSAQuestions = async (resumeStrengthScore: number): Promise<DSAQuestion[]> => {
  const difficulty = resumeStrengthScore > 70 ? "moderate to advanced" : "beginner to intermediate";
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are a technical interviewer.

Generate 5 adaptive DSA questions covering:

1. Arrays
2. Recursion
3. Sorting
4. Graph basics
5. Time Complexity

Difficulty should be based on the user's resume skill level.
Since the user's resume strength score is ${resumeStrengthScore}, generate ${difficulty} questions.

Return questions clearly numbered and concise. These should be open-ended questions that require a textual explanation or a small code snippet. Return in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER },
            topic: { type: Type.STRING },
            question: { type: Type.STRING }
          },
          required: ["id", "topic", "question"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};

export interface DSAEvaluation {
  score: number;
  weakestTopic: string;
  strongestTopic: string;
  suggestions: string[];
  feedback: string;
}

export const evaluateDSA = async (qa: { question: string; answer: string }[]): Promise<DSAEvaluation> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are evaluating a DSA assessment.

Questions and User Answers:
${JSON.stringify(qa)}

Evaluate:

1. Correctness of each answer (Score 0–10 per question)
2. Concept clarity
3. Algorithmic thinking depth
4. Time complexity understanding
5. Code logic reasoning quality

Then:

- Provide total DSA Score (0–100)
- Identify weakest topic
- Identify strongest topic
- Provide 3 focused improvement suggestions

Return structured evaluation report in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          weakestTopic: { type: Type.STRING },
          strongestTopic: { type: Type.STRING },
          suggestions: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          feedback: { type: Type.STRING, description: "The full structured evaluation report in Markdown format." }
        },
        required: ["score", "weakestTopic", "strongestTopic", "suggestions", "feedback"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const generateInterviewQuestions = async (resumeSummary: string): Promise<InterviewQuestion[]> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Based on this resume summary: "${resumeSummary}", generate 3 interview questions: 1 Technical, 1 Project discussion, and 1 HR question. Return in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ["Technical", "Project", "HR"] },
            question: { type: Type.STRING }
          },
          required: ["type", "question"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};

export const evaluateInterview = async (qa: { question: string; answer: string }[]): Promise<{ score: number; feedback: string }> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Evaluate these interview responses for communication clarity, technical depth, structure, and confidence tone.
    Responses: ${JSON.stringify(qa)}
    
    Provide a score (0-100) and structured feedback. Return in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          feedback: { type: Type.STRING }
        },
        required: ["score", "feedback"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const generateFinalReport = async (allData: any): Promise<FinalReport> => {
  const resume_score = allData.resume.resumeStrengthScore;
  const github_score = allData.github?.score || 0;
  const dsa_score = allData.dsaScore;
  const interview_score = allData.interview.score;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are an AI Career Intelligence System.

Below are performance indicators of a student:

Resume Score: ${resume_score}
GitHub Score: ${github_score}
DSA Score: ${dsa_score}
Interview Score: ${interview_score}

Perform the following tasks:

1. Calculate Final Placement Readiness Score (0–100) using weights: Resume(30%), GitHub(25%), DSA(25%), Interview(20%).
2. Categorize as: Early Stage (0–40), Developing (41–70), Placement Ready (71–85), Highly Competitive (86–100).
3. Identify biggest weakness, strongest advantage, and hiring risk factors.
4. Provide a structured 30-day improvement roadmap in Markdown.

5. For the Radar Chart Data, use this logic:
   "Based on the following performance indicators:
   Resume Score: ${resume_score}
   GitHub Score: ${github_score}
   DSA Score: ${dsa_score}
   Interview Score: ${interview_score}

   Distribute strengths across these categories (0–100 scale):
   1. DSA
   2. Backend Development
   3. Frontend Development
   4. AI/ML
   5. System Design
   6. Communication"

Return the result in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          readinessScore: { type: Type.NUMBER },
          category: { type: Type.STRING },
          explanation: { type: Type.STRING, description: "A brief summary of the overall profile." },
          radarScores: {
            type: Type.OBJECT,
            properties: {
              DSA: { type: Type.NUMBER },
              Backend: { type: Type.NUMBER },
              Frontend: { type: Type.NUMBER },
              AI_ML: { type: Type.NUMBER },
              System_Design: { type: Type.NUMBER },
              Communication: { type: Type.NUMBER }
            },
            required: ["DSA", "Backend", "Frontend", "AI_ML", "System_Design", "Communication"]
          },
          weaknesses: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of identified weaknesses, starting with the biggest one." },
          strongestAdvantage: { type: Type.STRING },
          hiringRiskFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          roadmap: { type: Type.STRING, description: "Markdown formatted 30-day roadmap" }
        },
        required: ["readinessScore", "category", "explanation", "radarScores", "weaknesses", "strongestAdvantage", "hiringRiskFactors", "roadmap"]
      }
    }
  });

  const result = JSON.parse(response.text || "{}");
  
  // Map radarScores to radarData array format for Recharts
  const radarData = [
    { subject: 'DSA', A: result.radarScores.DSA, fullMark: 100 },
    { subject: 'Backend', A: result.radarScores.Backend, fullMark: 100 },
    { subject: 'Frontend', A: result.radarScores.Frontend, fullMark: 100 },
    { subject: 'AI/ML', A: result.radarScores.AI_ML, fullMark: 100 },
    { subject: 'System Design', A: result.radarScores.System_Design, fullMark: 100 },
    { subject: 'Communication', A: result.radarScores.Communication, fullMark: 100 },
  ];

  return {
    readinessScore: result.readinessScore,
    category: result.category,
    explanation: result.explanation,
    radarData,
    weaknesses: result.weaknesses,
    strongestAdvantage: result.strongestAdvantage,
    hiringRiskFactors: result.hiringRiskFactors,
    roadmap: result.roadmap
  };
};
