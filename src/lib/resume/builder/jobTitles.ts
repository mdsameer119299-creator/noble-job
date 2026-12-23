/**
 * Job titles offered in the builder, grouped by industry. Each group names the role family (see roles.ts) that
 * drives its suggestions, so a title never borrows another profession's content because a word looks alike.
 * To add a title, append it to the line for its family.
 */

type Groups = [family: string, titles: string][]

const CATEGORIES: [name: string, groups: Groups][] = [
  ['Administration & Office Management', [
    ['admin', 'Office Assistant, Administrative Officer, Administrative Assistant, Office Administrator, Office Coordinator, Office Manager, Office Executive, Clerk, Junior Assistant, Executive Assistant, Personal Assistant, Secretary, Admin Executive, Facility Coordinator, Records Keeper'],
    ['computer', 'Computer Operator, Data Entry Operator, Back Office Executive, Typist, MIS Executive'],
    ['reception', 'Receptionist, Front Office Executive, Front Desk Coordinator'],
  ]],
  ['Accounting & Finance', [
    ['accounts', 'Accountant, Accounts Assistant, Accounts Executive, Junior Accountant, Senior Accountant, Accounts Manager, Chartered Accountant, Cost Accountant, Audit Assistant, Internal Auditor, Tax Consultant, GST Executive, Payroll Executive, Billing Executive, Bookkeeper, Tally Operator, Finance Executive, Finance Manager, Accounts Payable Executive, Accounts Receivable Executive, Treasury Executive, Chief Financial Officer'],
    ['analyst', 'Financial Analyst, Investment Analyst, Equity Research Analyst'],
  ]],
  ['Banking & Insurance', [
    ['banking', 'Bank Clerk, Bank Teller, Bank Cashier, Relationship Manager, Branch Manager, Loan Officer, Loan Processing Executive, Credit Analyst, Credit Officer, KYC Executive, Banking Operations Executive, Collection Executive, Microfinance Field Officer, Probationary Officer, Wealth Manager'],
    ['insurance', 'Insurance Advisor, Insurance Executive, Insurance Sales Manager, Claims Executive, Underwriter, Policy Servicing Executive, Actuarial Assistant, Insurance Surveyor'],
  ]],
  ['Sales & Business Development', [
    ['sales', 'Sales Executive, Sales Officer, Sales Representative, Field Sales Executive, Inside Sales Executive, Telecaller, Telesales Executive, Sales Coordinator, Sales Manager, Area Sales Manager, Regional Sales Manager, Territory Sales Executive, Business Development Executive, Business Development Associate, Business Development Manager, Key Account Manager, Channel Sales Manager, Pre-Sales Consultant, Sales Trainee, Real Estate Sales Executive, Medical Representative'],
  ]],
  ['Marketing & Digital Marketing', [
    ['marketing', 'Marketing Executive, Marketing Assistant, Marketing Coordinator, Marketing Manager, Brand Executive, Brand Manager, Market Research Executive, Event Marketing Executive, Public Relations Executive, Field Marketing Executive'],
    ['digital', 'Digital Marketing Executive, Digital Marketing Manager, Digital Marketing Intern, SEO Executive, SEO Analyst, SEM Specialist, PPC Executive, Social Media Executive, Social Media Manager, Performance Marketing Executive, Email Marketing Executive, E-commerce Marketing Executive'],
    ['content', 'Content Writer, Copywriter, Content Marketing Executive, Editor, Proofreader'],
  ]],
  ['Human Resources', [
    ['hr', 'HR Executive, HR Assistant, HR Trainee, HR Generalist, HR Manager, HR Business Partner, Recruiter, Talent Acquisition Executive, IT Recruiter, HR Coordinator, Payroll and HR Executive, Training and Development Executive, Employee Relations Executive, HR Operations Executive'],
  ]],
  ['IT & Software Development', [
    ['software', 'Software Developer, Software Engineer, Web Developer, Front-End Developer, Back-End Developer, Full Stack Developer, Java Developer, Python Developer, PHP Developer, .NET Developer, React Developer, Node.js Developer, Android Developer, iOS Developer, Mobile App Developer, WordPress Developer, Senior Software Developer, Software Trainee, Database Developer, ERP Developer'],
    ['testing', 'Software Tester, QA Engineer, Manual Test Engineer, Automation Test Engineer'],
    ['cloudsec', 'DevOps Engineer, Cloud Engineer, Cloud Architect, Cyber Security Analyst, Information Security Engineer'],
    ['itSupport', 'IT Support Executive, Desktop Support Engineer, System Administrator, Network Engineer, Network Administrator, Hardware Technician, Database Administrator, IT Help Desk Executive'],
  ]],
  ['Engineering & Technical', [
    ['mechanical', 'Mechanical Engineer, Maintenance Engineer, Quality Engineer, Quality Inspector, Design Engineer, CNC Operator, Fitter, Welder, Machinist, Service Technician, Automobile Mechanic, AC and Refrigeration Technician'],
    ['electrical', 'Electrical Engineer, Electrician, Electronics Engineer, Electrical Supervisor, Wireman, Lineman, Solar Technician, Instrumentation Technician'],
    ['engineering', 'Graduate Engineer Trainee, Engineering Manager, Project Engineer, Service Engineer, Chemical Engineer, Industrial Engineer, Environmental Engineer, Biomedical Engineer'],
  ]],
  ['Healthcare & Medical', [
    ['health', 'Staff Nurse, Nursing Assistant, ANM, GNM Nurse, Ward Attendant, Patient Care Assistant, Caretaker, Medical Assistant, Home Care Nurse'],
    ['clinical', 'Doctor, Medical Officer, Dentist, Physiotherapist, Optometrist, Dietitian, Nutritionist, Radiology Technician, Veterinary Doctor, Operation Theatre Technician'],
    ['lab', 'Pharmacist, Pharmacy Assistant, Lab Technician, Laboratory Assistant, Microbiologist, Quality Control Chemist'],
    ['admin', 'Hospital Administrator, Medical Coder, Medical Records Executive'],
  ]],
  ['Education & Teaching', [
    ['teaching', 'Teacher, Primary Teacher, TGT Teacher, PGT Teacher, Pre-Primary Teacher, Nursery Teacher, Mathematics Teacher, Science Teacher, English Teacher, Hindi Teacher, Computer Teacher, Social Science Teacher, Home Tutor, Online Tutor, Lecturer, Assistant Professor, Professor, Vocational Instructor, Corporate Trainer, Special Educator, School Principal, Academic Coordinator'],
  ]],
  ['Hospitality & Tourism', [
    ['hospitality', 'Hotel Management Trainee, Front Office Associate, Chef, Commis Chef, Cook, Kitchen Helper, Waiter, Steward, Barista, Housekeeping Attendant, Housekeeping Supervisor, Restaurant Manager, Food and Beverage Executive, Catering Supervisor'],
    ['travel', 'Travel Consultant, Tour Coordinator, Ticketing Executive, Tour Guide, Cabin Crew, Airport Ground Staff'],
  ]],
  ['Retail & Customer Service', [
    ['retail', 'Retail Sales Associate, Cashier, Store Executive, Store Manager, Showroom Sales Executive, Counter Sales Executive, Visual Merchandiser, Floor Supervisor'],
    ['support', 'Customer Support Executive, Customer Service Associate, Customer Care Executive, Call Centre Executive, BPO Executive, Chat Process Executive, Voice Process Executive, Customer Relationship Executive, Customer Success Manager, Helpline Executive'],
  ]],
  ['Manufacturing & Production', [
    ['mechanical', 'Production Manager, Production Supervisor, Production Engineer, Machine Operator, Assembly Line Worker, Quality Control Inspector, Plant Manager, Plant Operator, Maintenance Technician, Tool and Die Maker, Production Trainee, Packaging Operator, Safety Officer, Tailor, Sewing Machine Operator'],
  ]],
  ['Logistics & Supply Chain', [
    ['logistics', 'Logistics Executive, Logistics Coordinator, Supply Chain Executive, Supply Chain Manager, Warehouse Assistant, Warehouse Supervisor, Warehouse Manager, Store Keeper, Inventory Executive, Dispatch Executive, Purchase Executive, Procurement Manager, Import Export Executive, Forklift Operator, Picker and Packer'],
    ['driver', 'Driver, Delivery Executive, Delivery Rider, Courier Associate, Fleet Driver'],
  ]],
  ['Construction & Architecture', [
    ['civil', 'Civil Engineer, Site Engineer, Site Supervisor, Construction Manager, Quantity Surveyor, Land Surveyor, Civil Draughtsman, Billing Engineer, Safety Supervisor, Mason Supervisor'],
    ['architecture', 'Architect, Junior Architect, Architectural Draughtsman, Interior Designer, Urban Planner'],
  ]],
  ['Design & Creative', [
    ['design', 'Graphic Designer, UI Designer, UX Designer, UI UX Designer, Web Designer, Video Editor, Motion Graphics Designer, Animator, Illustrator, Fashion Designer, Product Designer, Photographer, Videographer, Creative Director'],
    ['content', 'Script Writer, Journalist, Content Creator'],
  ]],
  ['Data Science & Analytics', [
    ['analyst', 'Data Analyst, Business Analyst, Reporting Analyst, MIS Analyst, Research Analyst, Operations Analyst, Business Intelligence Analyst, Product Analyst, Marketing Analyst'],
    ['datascience', 'Data Scientist, Machine Learning Engineer, AI Engineer, Data Engineer, Junior Data Scientist, Statistician'],
  ]],
  ['Legal & Compliance', [
    ['legal', 'Legal Executive, Legal Assistant, Advocate, Legal Associate, Paralegal, Corporate Counsel, Company Secretary, Compliance Officer, Compliance Executive, Contract Specialist, Law Clerk, Legal Manager, Risk and Compliance Analyst'],
  ]],
  ['Government & Public Sector', [
    ['admin', 'Lower Division Clerk, Upper Division Clerk, Office Superintendent, Stenographer, Multi Tasking Staff, Gram Panchayat Assistant'],
    ['computer', 'Government Data Entry Operator, Panchayat Data Operator'],
    ['publicservice', 'Public Relations Officer, Field Investigator, Block Coordinator, District Coordinator, Social Worker, NGO Coordinator, Community Mobiliser, Programme Officer, Extension Officer'],
    ['security', 'Security Guard, Security Supervisor, Police Constable Aspirant, Fire Safety Officer, Watchman'],
  ]],
  ['Remote & Work From Home', [
    ['admin', 'Virtual Assistant, Remote Administrative Assistant'],
    ['support', 'Remote Customer Support Executive, Work From Home Chat Support'],
    ['computer', 'Online Data Entry Operator, Transcriptionist'],
    ['content', 'Freelance Content Writer, Translator'],
    ['teaching', 'Online Teacher, Online Tutor'],
    ['digital', 'Remote Social Media Executive, Freelance Digital Marketer'],
    ['software', 'Remote Software Developer, Freelance Web Developer'],
    ['design', 'Freelance Graphic Designer'],
    ['sales', 'Remote Sales Executive'],
  ]],
  ['Management & Leadership', [
    ['management', 'Project Manager, Operations Manager, Programme Manager, Product Manager, General Manager, Assistant General Manager, Project Coordinator, Operations Executive, Scrum Master, Management Trainee, Director of Operations, Chief Executive Officer, Chief Operating Officer, Cluster Manager, Business Head'],
  ]],
  ['Other Professional Roles', [
    ['hospitality', 'Housekeeping Staff, Office Pantry Staff'],
    ['health', 'Elderly Care Attendant'],
    ['publicservice', 'Counsellor, Career Counsellor, Fundraising Executive'],
    ['content', 'Public Speaker Coach, Technical Writer'],
    ['admin', 'Librarian, Event Coordinator, Event Manager'],
    ['fitness', 'Fitness Trainer, Yoga Instructor, Sports Coach, Beautician, Hair Stylist, Makeup Artist'],
    ['analyst', 'Research Assistant'],
  ]],
]

export interface JobCategory { name: string; titles: string[]; groups: { family: string; titles: string[] }[] }

const list = (s: string) => s.split(',').map(t => t.trim()).filter(Boolean)

export const JOB_CATEGORIES: JobCategory[] = CATEGORIES.map(([name, groups]) => {
  const parsed = groups.map(([family, titles]) => ({ family, titles: list(titles) }))
  return { name, groups: parsed, titles: parsed.flatMap(g => g.titles) }
})

const FAMILY = new Map<string, string>()
for (const c of JOB_CATEGORIES) {
  for (const g of c.groups) for (const t of g.titles) if (!FAMILY.has(t.toLowerCase())) FAMILY.set(t.toLowerCase(), g.family)
}

export const ALL_TITLES: string[] = [...new Set(JOB_CATEGORIES.flatMap(c => c.titles))]

/** The role family of a listed title, or null for a title the candidate typed themselves. */
export const familyOfTitle = (title: string): string | null => FAMILY.get(title.trim().toLowerCase().replace(/\s+/g, ' ')) ?? null

export const titlesOfFamily = (family: string): string[] =>
  [...new Set(JOB_CATEGORIES.flatMap(c => c.groups.filter(g => g.family === family).flatMap(g => g.titles)))]
