export type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  college_name: string | null;
  academic_stream: string | null;
  course: string | null;
  specialization: string | null;
  study_year: string | null;
  skills: string[];
  career_interests: string[];
  preferred_roles: string[];
  prep_goals: string | null;
  onboarded: boolean;
  created_at: string;
};

export type InterviewMode = 'voice' | 'text';
export type InterviewType = 'HR Interview' | 'Technical Interview' | 'Behavioral Interview' | 'Domain-Specific Interview';
export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type Interview = {
  id: string;
  user_id: string;
  job_role: string;
  interview_type: InterviewType;
  difficulty: Difficulty;
  interview_mode: InterviewMode;
  status: 'in_progress' | 'completed';
  overall_score: number | null;
  started_at: string;
  completed_at: string | null;
};

export type InterviewQuestion = {
  id: string;
  interview_id: string;
  question_text: string;
  question_type: string;
  question_order: number;
};

export type InterviewAnswer = {
  id: string;
  interview_id: string;
  question_id: string;
  answer_text: string;
  relevance_score: number | null;
  correctness_score: number | null;
  completeness_score: number | null;
  clarity_score: number | null;
  feedback: string | null;
  word_count: number | null;
  duration_seconds: number | null;
  created_at: string;
};

export type VoiceMetrics = {
  pace?: string;
  filler_word_count?: number;
  structure?: number;
};

export type PerformanceReport = {
  id: string;
  interview_id: string;
  user_id: string;
  overall_score: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  topics_to_practice: string[];
  voice_metrics: VoiceMetrics | null;
  demo: boolean;
  created_at: string;
};

export type PracticeRecommendation = {
  id: string;
  user_id: string;
  topic: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'completed' | 'dismissed';
  created_at: string;
};

export type ConversationTurn = {
  question: string;
  answer: string;
  questionId?: string;
};

export type AIQuestionsResponse = {
  demo: boolean;
  questions: string[];
};

export type AINextTurnResponse = {
  demo: boolean;
  acknowledgment: string;
  follow_up: string;
};

export type AIAnswerEval = {
  relevance: number;
  correctness: number;
  completeness: number;
  clarity: number;
  feedback: string;
};

export type AIEvaluateResponse = {
  demo: boolean;
  answers: AIAnswerEval[];
  report: {
    overall_score: number;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    topics_to_practice: string[];
    voice_metrics: VoiceMetrics | null;
  };
};

export type AIRecommendationsResponse = {
  demo: boolean;
  recommendations: Array<{ topic: string; reason: string; priority: 'high' | 'medium' | 'low' }>;
};
