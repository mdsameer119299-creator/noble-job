/** Fixed choices used by the builder's dropdowns. */

export const INDUSTRIES = [
  'Accounting & Audit', 'Agriculture & Food Processing', 'Automobile', 'Aviation', 'Banking & Financial Services', 'BPO & Call Centre',
  'Construction & Real Estate', 'Consulting', 'E-commerce', 'Education & Training', 'Energy & Power', 'Entertainment & Media', 'FMCG',
  'Government & Public Sector', 'Healthcare & Hospitals', 'Hospitality & Tourism', 'Information Technology', 'Insurance', 'Legal Services',
  'Logistics & Transport', 'Manufacturing', 'Marketing & Advertising', 'NGO & Social Work', 'Pharmaceuticals', 'Retail', 'Security Services',
  'Telecom', 'Textile & Apparel',
]

export const CAREER_LEVELS = ['Fresher', 'Entry Level', 'Junior', 'Mid-Level', 'Senior', 'Manager', 'Director', 'Executive']
export const EMPLOYMENT_TYPES = ['Full-Time', 'Part-Time', 'Contract', 'Internship', 'Freelance']
export const WORK_MODES = ['Office', 'Hybrid', 'Remote']
export const SENIORITY_LEVELS = ['Trainee / Intern', 'Junior', 'Mid-Level', 'Senior', 'Team Lead / Supervisor', 'Manager', 'Director']

export const DEPARTMENTS = [
  'Accounts & Finance', 'Administration', 'Business Development', 'Customer Service', 'Design', 'Engineering', 'Human Resources',
  'Information Technology', 'Legal & Compliance', 'Logistics & Stores', 'Maintenance', 'Marketing', 'Operations', 'Production', 'Purchase',
  'Quality', 'Research & Development', 'Sales', 'Security', 'Teaching & Academics',
]

export const LANGUAGES = [
  'English', 'Hindi', 'Assamese', 'Bengali', 'Bodo', 'Dogri', 'Gujarati', 'Kannada', 'Kashmiri', 'Konkani', 'Maithili', 'Malayalam',
  'Manipuri', 'Marathi', 'Nepali', 'Odia', 'Punjabi', 'Sanskrit', 'Santali', 'Sindhi', 'Tamil', 'Telugu', 'Urdu', 'Bhojpuri',
  'Arabic', 'French', 'German', 'Japanese', 'Mandarin Chinese', 'Spanish',
]

export const INTEREST_GROUPS: { label: string; options: string[] }[] = [
  { label: 'Reading and writing', options: ['Reading', 'Writing', 'Research', 'Blogging'] },
  { label: 'Sports and fitness', options: ['Sports', 'Fitness', 'Cricket', 'Football', 'Badminton', 'Chess', 'Yoga', 'Running'] },
  { label: 'Creative', options: ['Creative Activities', 'Photography', 'Music', 'Drawing', 'Dancing', 'Cooking', 'Gardening'] },
  { label: 'People and community', options: ['Volunteering', 'Community Activities', 'Public Speaking', 'Mentoring', 'Debating'] },
  { label: 'Learning and ideas', options: ['Technology', 'Entrepreneurship', 'Travelling', 'Learning Languages', 'Quizzing'] },
]

export const SOFT_SKILLS = [
  'Communication', 'Teamwork', 'Time Management', 'Problem Solving', 'Leadership', 'Adaptability', 'Attention to Detail', 'Patience',
  'Creativity', 'Negotiation', 'Active Listening', 'Punctuality', 'Organisation', 'Decision Making', 'Critical Thinking', 'Confidentiality',
  'Presentation Skills', 'Business Communication', 'Written Communication', 'Customer Service', 'Team Leadership', 'Discipline', 'Vigilance',
]

/** Common technical skills offered in search, in addition to those of the chosen role. */
export const COMMON_SKILLS = [
  'MS Excel', 'MS Word', 'MS PowerPoint', 'MS Office', 'Email Handling', 'Typing', 'Data Entry', 'Tally', 'GST', 'Bookkeeping',
  'SEO', 'SEM', 'Social Media Marketing', 'Google Ads', 'Meta Ads', 'Content Marketing', 'Google Analytics', 'Canva',
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'PHP', 'React', 'Node.js', 'HTML and CSS', 'SQL', 'Git', 'Linux', 'AWS', 'Azure',
  'Power BI', 'Tableau', 'AutoCAD', 'Photoshop', 'CorelDRAW', 'Internet and Email', 'CRM Tools', 'Billing Software',
]

/** Qualification choices per education level. The candidate can always type a different one. */
export const QUALIFICATIONS: Record<string, string[]> = {
  diploma: ['Diploma in Civil Engineering', 'Diploma in Mechanical Engineering', 'Diploma in Electrical Engineering', 'Diploma in Electronics Engineering',
    'Diploma in Computer Science', 'Diploma in Automobile Engineering', 'Diploma in Pharmacy (D.Pharm)', 'Diploma in Elementary Education (D.El.Ed)',
    'Diploma in Hotel Management', 'Diploma in Nursing (GNM)', 'Diploma in Medical Lab Technology', 'Diploma in Computer Applications (DCA)'],
  iti: ['ITI Electrician', 'ITI Fitter', 'ITI Welder', 'ITI Turner', 'ITI Machinist', 'ITI Mechanic (Motor Vehicle)', 'ITI Diesel Mechanic',
    'ITI COPA (Computer Operator and Programming Assistant)', 'ITI Draughtsman (Civil)', 'ITI Electronics Mechanic', 'ITI Plumber', 'ITI Refrigeration and AC'],
  undergraduate: ['B.A.', 'B.Sc.', 'B.Com', 'BBA', 'BCA', 'B.Tech', 'B.E.', 'B.Ed', 'B.Pharm', 'LL.B', 'BHM', 'B.Des', 'B.Arch', 'MBBS', 'BDS', 'B.Sc. Nursing'],
  graduation: ['B.A.', 'B.Sc.', 'B.Com', 'BBA', 'BCA', 'B.Tech', 'B.E.', 'B.Ed', 'B.Pharm', 'LL.B', 'BHM', 'B.Des', 'B.Arch', 'MBBS', 'BDS', 'B.Sc. Nursing'],
  postgraduation: ['PG Diploma in Management (PGDM)', 'PG Diploma in Computer Applications (PGDCA)', 'PG Diploma in Human Resources', 'PG Diploma in Journalism',
    'M.A.', 'M.Sc.', 'M.Com', 'MBA', 'MCA', 'M.Tech'],
  masters: ['M.A.', 'M.Sc.', 'M.Com', 'MBA', 'MCA', 'M.Tech', 'M.E.', 'M.Ed', 'M.Pharm', 'LL.M', 'MSW', 'M.Des', 'M.Arch'],
  doctorate: ['Ph.D.', 'Doctor of Medicine (MD)', 'D.Litt', 'D.Sc.'],
  certification: ['Chartered Accountant (CA)', 'Company Secretary (CS)', 'Cost and Management Accountant (CMA)', 'CCC (NIELIT)', 'O Level (NIELIT)',
    'Tally Certification', 'AWS Certification', 'PMP', 'CTET'],
  other: [],
}

export const SENIOR_SCHOOL = ['Class XII', 'Intermediate', 'Higher Secondary Certificate (HSC)', 'Pre-University (PUC)']
