import type { InterviewType } from './types';

export const ACADEMIC_STREAMS = [
  'Engineering & Technology',
  'Commerce & Accounting',
  'Business & Management',
  'Arts & Humanities',
  'Science',
  'Computer Applications',
  'Other',
] as const;

export const STUDY_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'] as const;

export const CAREER_ROLES: Record<string, string[]> = {
  'Engineering & Technology': [
    'Software Developer',
    'Mechanical Engineer',
    'Electronics Engineer',
    'Civil Engineer',
  ],
  'Commerce & Accounting': [
    'Accountant',
    'Financial Analyst',
    'Banking Associate',
    'Tax Assistant',
  ],
  'Business & Management': [
    'Marketing Associate',
    'HR Executive',
    'Business Analyst',
    'Operations Associate',
  ],
  'Arts & Humanities': [
    'Content Writer',
    'Communication Associate',
    'Social Media Executive',
    'Graphic Designer',
  ],
  Science: ['Research Assistant', 'Laboratory Associate', 'Data Analyst'],
  'Computer Applications': ['Web Developer', 'Software Tester', 'Data Analyst'],
  Other: ['Project Coordinator', 'Customer Success Associate', 'Sales Executive'],
};

export const INTERVIEW_TYPES: InterviewType[] = [
  'HR Interview',
  'Technical Interview',
  'Behavioral Interview',
  'Domain-Specific Interview',
];

export const INTERVIEW_TYPE_DESCRIPTIONS: Record<InterviewType, string> = {
  'HR Interview': 'Motivation, culture fit, salary and general professional questions.',
  'Technical Interview': 'Subject knowledge, tools and role-specific problem solving.',
  'Behavioral Interview': 'Past situations, teamwork, leadership and conflict handling.',
  'Domain-Specific Interview': 'Deep-dive into your specialization and industry awareness.',
};

export const DIFFICULTY_DESCRIPTIONS: Record<string, string> = {
  Beginner: 'Friendly questions, more guidance, ideal for first-timers.',
  Intermediate: 'Standard campus placement and internship depth.',
  Advanced: 'Pressure-tested questions with probing follow-ups.',
};

export const DURATION_OPTIONS = [10, 15, 20, 30] as const;
