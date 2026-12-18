import type { OpportunityListing } from '../types';

export interface ProjectBrief {
  id: string;
  title: string;
  category:
    | 'Coding Challenges'
    | 'Mini-Projects'
    | 'Real-World Case Studies'
    | 'Communication Exercises'
    | 'Aptitude Challenges'
    | 'Portfolio Projects';
  careerTrack: string;
  problemStatement: string;
  objectives: string[];
  requiredSkills: string[];
  instructions: string[];
  expectedDeliverables: string[];
  rubricCriteria: string[];
}

export const CAREER_SKILL_TEMPLATES: Record<
  string,
  Array<{ skillName: string; requiredLevel: number; priority: 'high' | 'medium' | 'low' }>
> = {
  'Data Analyst': [
    { skillName: 'Excel & Spreadsheets', requiredLevel: 80, priority: 'high' },
    { skillName: 'SQL Querying', requiredLevel: 85, priority: 'high' },
    { skillName: 'Python (Pandas/NumPy)', requiredLevel: 75, priority: 'high' },
    { skillName: 'Statistics & Probability', requiredLevel: 70, priority: 'medium' },
    { skillName: 'Data Visualization', requiredLevel: 80, priority: 'high' },
    { skillName: 'Business Communication', requiredLevel: 75, priority: 'medium' },
  ],
  'Software Developer': [
    { skillName: 'Data Structures & Algorithms', requiredLevel: 80, priority: 'high' },
    { skillName: 'TypeScript / JavaScript', requiredLevel: 85, priority: 'high' },
    { skillName: 'Backend APIs & Databases', requiredLevel: 75, priority: 'high' },
    { skillName: 'Git & Version Control', requiredLevel: 80, priority: 'medium' },
    { skillName: 'Testing & Debugging', requiredLevel: 70, priority: 'medium' },
    { skillName: 'System Communication', requiredLevel: 70, priority: 'low' },
  ],
  'AI Engineer': [
    { skillName: 'Python Programming', requiredLevel: 85, priority: 'high' },
    { skillName: 'Linear Algebra & Calculus', requiredLevel: 70, priority: 'medium' },
    { skillName: 'Machine Learning Foundations', requiredLevel: 80, priority: 'high' },
    { skillName: 'LLM Prompting & Evaluation', requiredLevel: 80, priority: 'high' },
    { skillName: 'Data Pipelines & APIs', requiredLevel: 75, priority: 'medium' },
    { skillName: 'Responsible AI Practices', requiredLevel: 70, priority: 'medium' },
  ],
  'Cybersecurity Analyst': [
    { skillName: 'Networking & TCP/IP', requiredLevel: 85, priority: 'high' },
    { skillName: 'Linux & Shell Scripting', requiredLevel: 80, priority: 'high' },
    { skillName: 'Web Security (OWASP Top 10)', requiredLevel: 80, priority: 'high' },
    { skillName: 'Log Analysis & SIEM Basics', requiredLevel: 75, priority: 'medium' },
    { skillName: 'Incident Documentation', requiredLevel: 75, priority: 'medium' },
  ],
  'UI/UX Designer': [
    { skillName: 'User Research & Interviews', requiredLevel: 80, priority: 'high' },
    { skillName: 'Wireframing & Information Architecture', requiredLevel: 85, priority: 'high' },
    { skillName: 'Figma & Component Systems', requiredLevel: 85, priority: 'high' },
    { skillName: 'Accessibility (WCAG Contrast)', requiredLevel: 75, priority: 'medium' },
    { skillName: 'Usability Testing & Storytelling', requiredLevel: 75, priority: 'medium' },
  ],
};

export const PROJECT_LAB_BRIEFS: ProjectBrief[] = [
  {
    id: 'proj_expense_tracker',
    title: 'Personal Expense Tracker & Monthly Budget Analyzer',
    category: 'Portfolio Projects',
    careerTrack: 'Software Developer',
    problemStatement:
      'Students often struggle to categorize daily hostel, commute, and learning expenses and visualize where monthly budgets leak.',
    objectives: [
      'Design a clean data model for transactions, categories, and monthly limits.',
      'Build interactive filtering by category and date range with persistent state.',
      'Surface actionable weekly spending trends using accessible charts.',
    ],
    requiredSkills: ['HTML/CSS', 'TypeScript or JavaScript', 'State Management', 'Data Aggregation'],
    instructions: [
      'Create add/edit/delete transaction flows with form validation.',
      'Implement category breakdown calculations and budget threshold alerts.',
      'Write a clear README explaining architecture, trade-offs, and test cases.',
    ],
    expectedDeliverables: [
      'Public GitHub repository with clean commit history',
      'Screenshots or live demo URL',
      '200-word reflection on edge cases handled',
    ],
    rubricCriteria: [
      'Input validation and clean state separation',
      'Clarity of monthly budget summary and filtering UX',
      'Code structure and documentation quality',
      'Portfolio presentation readiness',
    ],
  },
  {
    id: 'proj_sales_dashboard',
    title: 'Retail Sales & Customer Cohort Dashboard',
    category: 'Real-World Case Studies',
    careerTrack: 'Data Analyst',
    problemStatement:
      'A regional retail store has 12 months of messy CSV order logs and needs clarity on top-performing SKUs, seasonal dips, and repeat customer behavior.',
    objectives: [
      'Clean missing values, duplicate orders, and inconsistent date formats.',
      'Calculate revenue growth, average order value, and retention cohorts.',
      'Present 3 concrete business recommendations backed by charts.',
    ],
    requiredSkills: ['SQL or Excel', 'Python (Pandas)', 'Data Cleaning', 'Storytelling'],
    instructions: [
      'Document every data cleaning step and assumption before computing KPIs.',
      'Use SQL queries or pivot tables to segment by region and category.',
      'Summarize executive findings in a concise 1-page narrative.',
    ],
    expectedDeliverables: [
      'Cleaned dataset script or SQL notebook',
      '3-chart analytical summary',
      'Actionable business recommendations memo',
    ],
    rubricCriteria: [
      'Data hygiene and explicit handling of anomalies',
      'Metric accuracy and logical grouping',
      'Clarity of visual hierarchy and annotations',
      'Actionability of recommendations',
    ],
  },
  {
    id: 'proj_student_mgmt',
    title: 'Campus Club & Student Attendance System',
    category: 'Mini-Projects',
    careerTrack: 'Software Developer',
    problemStatement:
      'College clubs track member attendance and event sign-ups in scattered spreadsheets, causing lost participation records.',
    objectives: [
      'Model students, events, and attendance statuses cleanly.',
      'Support fast search, attendance marking, and CSV export.',
      'Prevent duplicate check-ins for the same event.',
    ],
    requiredSkills: ['CRUD APIs', 'Database Modeling', 'Search & Filtering'],
    instructions: [
      'Design normalized schemas for students, events, and attendance logs.',
      'Build search and filter controls for event coordinators.',
      'Include sample seed data and unit tests for duplicate prevention.',
    ],
    expectedDeliverables: [
      'Source repository with schema diagram',
      'Exportable attendance report sample',
    ],
    rubricCriteria: [
      'Relational data integrity',
      'Coordinator workflow speed and ergonomics',
      'Error handling and documentation',
    ],
  },
  {
    id: 'proj_onboarding_ux',
    title: 'Low-Bandwidth Mobile Learning Onboarding Redesign',
    category: 'Portfolio Projects',
    careerTrack: 'UI/UX Designer',
    problemStatement:
      'First-generation students on budget Android phones abandon lengthy onboarding forms due to heavy assets and confusing jargon.',
    objectives: [
      'Reduce onboarding friction to 3 focused screens under 2 minutes.',
      'Ensure readable typography, high contrast, and bilingual labels.',
      'Validate prototype with 3 peer usability walkthroughs.',
    ],
    requiredSkills: ['User Flows', 'Wireframing', 'Accessibility', 'Figma'],
    instructions: [
      'Audit existing multi-step onboarding friction points.',
      'Design mobile-first wireframes with >= 44px touch targets.',
      'Document peer feedback and iterate on one clear pain point.',
    ],
    expectedDeliverables: [
      'Clickable Figma link or annotated wireframes',
      'Usability testing notes from 3 peers',
    ],
    rubricCriteria: [
      'Clarity of user problem and constraints',
      'Accessibility and touch-target ergonomics',
      'Evidence of iteration from peer feedback',
    ],
  },
  {
    id: 'proj_star_comm',
    title: 'STAR Method Technical Project Pitch Drill',
    category: 'Communication Exercises',
    careerTrack: 'Interview Preparation',
    problemStatement:
      'Many capable students struggle in interviews because they describe tools used rather than problem context, trade-offs, and measurable results.',
    objectives: [
      'Structure one past project into a crisp 90-second STAR narrative.',
      'Articulate one technical trade-off and one debugging lesson clearly.',
    ],
    requiredSkills: ['Structured Storytelling', 'Technical Clarity', 'Conciseness'],
    instructions: [
      'Write your Situation, Task, Action, and Result in under 220 words.',
      'Record or practice out loud, removing filler jargon.',
      'Submit your written script for AI rubric clarity feedback.',
    ],
    expectedDeliverables: ['Structured STAR pitch script', 'Follow-up Q&A bullet answers'],
    rubricCriteria: [
      'Specificity of student’s individual contribution',
      'Technical trade-off explanation',
      'Concise, jargon-free delivery',
    ],
  },
  {
    id: 'proj_sql_aptitude',
    title: 'SQL Joins & Window Functions Query Challenge',
    category: 'Coding Challenges',
    careerTrack: 'Data Analyst',
    problemStatement:
      'Analytical interviews routinely test multi-table joins, NULL edge cases, and top-N per group ranking queries.',
    objectives: [
      'Write 5 clean SQL queries solving cohort retention and ranking problems.',
      'Explain NULL behavior in LEFT JOIN vs INNER JOIN filtering.',
    ],
    requiredSkills: ['SQL', 'Joins', 'Window Functions', 'Edge-case Reasoning'],
    instructions: [
      'Solve all 5 query prompts using CTEs and ROW_NUMBER() / DENSE_RANK().',
      'Include a short explanation of query execution order.',
    ],
    expectedDeliverables: ['SQL query solutions', 'Written explanation of NULL handling'],
    rubricCriteria: [
      'SQL correctness and readability',
      'Edge-case handling (ties, NULLs)',
      'Clarity of written reasoning',
    ],
  },
];

// Clearly labeled demonstration listings for Opportunity Radar when live external feeds are not connected.
export const DEMO_OPPORTUNITIES: OpportunityListing[] = [
  {
    id: 'demo_opp_nptel',
    title: 'NPTEL Free Online Certification Courses (Demonstration Sample)',
    organization: 'NPTEL / IITs & IISc (Sample Portal Listing)',
    category: 'Free Certifications',
    eligibility: 'Undergraduate & postgraduate students across all streams',
    location: 'Online (India)',
    deadline: 'Seasonal Enrollment Cycles — Check Official Portal',
    cost: 'Free to learn (nominal exam fee with scholarships available)',
    applicationUrl: 'https://nptel.ac.in/',
    description:
      'Demonstration listing illustrating how CareerLift connects students with free foundational university coursework in Python, DBMS, Data Structures, and Communication.',
    isDemo: true,
  },
  {
    id: 'demo_opp_swayam',
    title: 'SWAYAM Digital Skills & Credit Transfer Courses (Demonstration Sample)',
    organization: 'Ministry of Education — SWAYAM (Sample Portal Listing)',
    category: 'Student Programs',
    eligibility: 'College students seeking accessible regional & English courses',
    location: 'Online / Regional Language Support',
    deadline: 'Semester Enrollment — Verify on Official Site',
    cost: 'Free',
    applicationUrl: 'https://swayam.gov.in/',
    description:
      'Demonstration listing highlighting government-backed accessible learning modules aligned with undergraduate curricula.',
    isDemo: true,
  },
  {
    id: 'demo_opp_github_pack',
    title: 'GitHub Student Developer Pack (Demonstration Sample)',
    organization: 'GitHub Education (Sample Resource Listing)',
    category: 'Student Programs',
    eligibility: 'Verified students aged 13+ with a school-issued email or ID',
    location: 'Remote / Global',
    deadline: 'Rolling Verification',
    cost: 'Free for verified students',
    applicationUrl: 'https://education.github.com/pack',
    description:
      'Demonstration listing showing student access to developer tools, cloud credits, and learning platforms.',
    isDemo: true,
  },
  {
    id: 'demo_opp_swe_intern',
    title: 'Summer Software Engineering Intern — Campus Track (Demonstration Sample)',
    organization: 'Sample Tech Partner (Demonstration Listing)',
    category: 'Internships',
    eligibility: '2nd & 3rd year B.Tech / B.Sc / BCA students with 2+ portfolio projects',
    location: 'Hybrid / Remote',
    deadline: 'Sample Deadline: Rolling Review',
    cost: 'Free to apply (Stipend role)',
    applicationUrl: 'https://example.org/demo-internship',
    description:
      'Clearly labeled demonstration internship listing so students can test Opportunity Radar filtering, bookmarking, and application status tracking.',
    isDemo: true,
  },
  {
    id: 'demo_opp_data_hackathon',
    title: 'Civic Open-Data Analytics Challenge (Demonstration Sample)',
    organization: 'Sample Civic Data Collective (Demonstration Listing)',
    category: 'Hackathons',
    eligibility: 'Teams of 1–4 students interested in SQL, Python, and visualization',
    location: 'Remote',
    deadline: 'Sample Deadline: Next Cohort',
    cost: 'Free',
    applicationUrl: 'https://example.org/demo-hackathon',
    description:
      'Demonstration hackathon entry showing team eligibility, deliverables, and application tracking workflow.',
    isDemo: true,
  },
  {
    id: 'demo_opp_merit_scholarship',
    title: 'First-Generation STEM Bridge Scholarship (Demonstration Sample)',
    organization: 'Sample Education Foundation (Demonstration Listing)',
    category: 'Scholarships',
    eligibility: 'First-generation undergraduate students in regional colleges',
    location: 'India (All States)',
    deadline: 'Sample Deadline: Annual Cycle',
    cost: 'Free to apply',
    applicationUrl: 'https://example.org/demo-scholarship',
    description:
      'Demonstration scholarship listing showing how students can discover financial aid and laptop/internet grants.',
    isDemo: true,
  },
];

export const STARTER_RESOURCES_PRESETS = [
  {
    title: 'CS50x Introduction to Computer Science',
    url: 'https://cs50.harvard.edu/x/',
    resourceType: 'online_course' as const,
    category: 'Programming' as const,
    relatedSkill: 'Problem Solving & C/Python',
    description: 'Comprehensive foundational computer science course covering algorithms, memory, SQL, and web apps.',
    difficulty: 'Beginner' as const,
    costType: 'Free' as const,
  },
  {
    title: 'SQLBolt — Interactive SQL Lessons',
    url: 'https://sqlbolt.com/',
    resourceType: 'coding_platform' as const,
    category: 'Data Science' as const,
    relatedSkill: 'SQL Querying',
    description: 'Interactive browser-based SQL exercises covering SELECT, JOINs, aggregations, and schema design.',
    difficulty: 'Beginner' as const,
    costType: 'Free' as const,
  },
  {
    title: 'MDN Web Docs — JavaScript & Web APIs',
    url: 'https://developer.mozilla.org/en-US/docs/Learn',
    resourceType: 'documentation' as const,
    category: 'Programming' as const,
    relatedSkill: 'Web Development',
    description: 'Authoritative structured tutorials and reference docs for HTML, CSS, JavaScript, and accessibility.',
    difficulty: 'Beginner' as const,
    costType: 'Free' as const,
  },
];
