import { familyOfTitle } from './jobTitles'

/**
 * Role knowledge used to draft suggestions. Nothing here is a fact about the candidate: every line is shown as
 * a suggestion and reaches the resume only when the candidate ticks it.
 * Duties are written in the past tense; generate.ts puts them in the present tense for a current job.
 */

export type Seniority = 'trainee' | 'junior' | 'mid' | 'senior' | 'lead' | 'manager'

export interface RoleProfile {
  key: string
  match: RegExp
  /** Completes "experience in …". Empty when unknown. */
  field: string
  duties: string[]
  skills: string[]
  projects: string[]
  /** Profession-specific lines for senior titles; otherwise the generic ladder is used. */
  ladder?: Partial<Record<'senior' | 'lead' | 'manager', string[]>>
}

const p = (key: string, match: RegExp, field: string, duties: string[], skills: string[], projects: string[], ladder?: RoleProfile['ladder']): RoleProfile =>
  ({ key, match, field, duties, skills, projects, ladder })

/** Order matters: the first match wins, so narrower titles come first. */
export const ROLES: RoleProfile[] = [
  p('digital', /digital\s*market|\bseo\b|\bsem\b|\bppc\b|social\s*media|performance\s*market|email\s*market/i, 'digital marketing', [
    'Planned and published social media content', 'Improved website pages and content for search engines', 'Set up and monitored paid ad campaigns',
    'Researched keywords and audience interests', 'Wrote copy for posts, ads and emails', 'Tracked campaign performance and shared reports',
    'Maintained the content calendar', 'Coordinated with designers for creative material', 'Updated website content and landing pages', 'Sent email campaigns and reviewed open and click results',
  ], ['SEO', 'SEM', 'Social Media Marketing', 'Google Ads', 'Meta Ads', 'Content Marketing', 'Google Analytics', 'Keyword Research', 'Email Marketing', 'Canva', 'Copywriting', 'Communication'], [
    'One-month social media calendar for a local business', 'Keyword research and on-page SEO review of a website', 'Sample ad campaign plan with budget and audience',
  ]),
  p('banking', /\bbank|loan|\bcredit\b|teller|\bkyc\b|microfinance/i, 'banking', [
    'Handled customer account requests at the counter or desk', 'Processed deposits, withdrawals and transfers as per procedure', 'Verified customer documents and KYC details',
    'Explained accounts, deposits and loan products', 'Collected and checked loan application documents', 'Followed up on pending instalments', 'Recorded transactions accurately in the banking system',
    'Followed compliance and security procedures', 'Balanced cash at the end of the day', 'Resolved or escalated customer complaints',
  ], ['Customer Service', 'Cash Handling', 'KYC Documentation', 'MS Excel', 'Banking Software', 'Loan Processing', 'Communication', 'Attention to Detail'], [
    'Loan document checklist', 'Customer query log with resolution status',
  ]),
  p('insurance', /insurance|actuar|underwrit|claims/i, 'insurance', [
    'Explained policy features, cover and exclusions to customers', 'Collected proposal forms and supporting documents', 'Followed up on renewals and premium payments',
    'Recorded claims and checked the documents received', 'Updated policy records accurately', 'Coordinated with surveyors, agents and the branch', 'Answered customer questions about claim status', 'Followed regulatory and company guidelines',
  ], ['Policy Servicing', 'Claims Documentation', 'Customer Service', 'Communication', 'MS Excel', 'Negotiation', 'Attention to Detail'], [
    'Policy renewal tracker', 'Claim document checklist',
  ]),
  p('legal', /legal|lawyer|advocate|paralegal|compliance|company\s*secretary|counsel\b|law\s*clerk/i, 'legal and compliance work', [
    'Researched laws, rules and case material', 'Drafted and reviewed agreements and legal notices', 'Maintained case files and hearing dates', 'Prepared documents for filing',
    'Tracked statutory and compliance deadlines', 'Coordinated with advocates, authorities and internal teams', 'Kept registers and records required for compliance', 'Summarised legal points for management or seniors',
  ], ['Legal Research', 'Drafting', 'Contract Review', 'Compliance Tracking', 'Documentation', 'MS Word', 'Attention to Detail', 'Communication'], [
    'Compliance calendar for a small business', 'Case summary on a topic of interest',
  ]),
  p('datascience', /data\s*scien|machine\s*learning|deep\s*learning|\bai\s*engineer|data\s*engineer|statistician/i, 'data science', [
    'Cleaned and prepared data for analysis', 'Explored data and summarised findings', 'Built and evaluated predictive models', 'Wrote queries and scripts to collect data',
    'Built or maintained data pipelines', 'Visualised results for non-technical readers', 'Documented experiments and assumptions', 'Worked with stakeholders to define the question', 'Checked model results against new data',
  ], ['Python', 'SQL', 'Statistics', 'Machine Learning', 'Pandas', 'NumPy', 'Data Visualisation', 'Power BI', 'Git', 'Problem Solving'], [
    'Prediction model on a public dataset', 'Exploratory analysis report with charts', 'Small data pipeline with scheduled refresh',
  ]),
  p('testing', /\bqa\b|\btester\b|test\s*engineer|software\s*testing/i, 'software testing', [
    'Wrote test cases from requirements', 'Executed test cases and recorded results', 'Reported defects with clear steps to reproduce', 'Retested fixes and closed verified defects',
    'Ran regression testing before releases', 'Automated repeated test scenarios', 'Reviewed requirements to find gaps early', 'Worked with developers to reproduce issues',
  ], ['Manual Testing', 'Test Case Design', 'Bug Tracking', 'Selenium', 'API Testing', 'SQL', 'Git', 'Attention to Detail'], [
    'Test plan and test cases for a sample app', 'Automated login and search tests',
  ]),
  p('cloudsec', /cloud|dev[\s-]?ops|cyber|information\s*security|network\s*security|security\s*(analyst|engineer)/i, 'cloud, operations and security', [
    'Set up and maintained servers and cloud services', 'Monitored systems and responded to alerts', 'Automated deployment or maintenance tasks', 'Managed user access and permissions',
    'Applied security patches and updates', 'Checked backups and recovery steps', 'Investigated incidents and recorded the cause', 'Documented infrastructure and procedures',
  ], ['AWS', 'Azure', 'Linux', 'Docker', 'Networking', 'CI/CD', 'Git', 'Security Basics', 'Scripting', 'Troubleshooting'], [
    'Automated deployment pipeline for a small app', 'Hardening checklist for a Linux server',
  ]),
  p('clinical', /doctor|physician|dentist|physiotherap|surgeon|veterinar|optometr|radiolog|dietitian|nutritionist|medical\s*officer|operation\s*theatre/i, 'clinical care', [
    'Assessed patients and recorded their history', 'Carried out procedures within my qualification and scope', 'Explained conditions and care plans to patients', 'Maintained accurate clinical records',
    'Followed infection control and safety protocols', 'Referred cases to specialists when needed', 'Followed up on patient progress', 'Worked with nurses and support staff on patient care',
  ], ['Patient Assessment', 'Clinical Documentation', 'Patient Counselling', 'Infection Control', 'Communication', 'Teamwork'], [
    'Patient education material on a common condition', 'Clinic workflow checklist',
  ]),
  p('architecture', /architect|interior\s*design|urban\s*plan/i, 'architecture and interiors', [
    'Prepared layout plans and drawings from client needs', 'Developed design options and presented them', 'Prepared 3D views or models', 'Selected materials and finishes with the client',
    'Coordinated with engineers and contractors', 'Visited sites to check work against drawings', 'Prepared quantity and cost notes', 'Revised drawings based on feedback',
  ], ['AutoCAD', 'SketchUp', 'Revit', '3ds Max', 'Space Planning', 'Material Selection', 'Presentation Skills'], [
    'Floor plan and 3D view of a small home', 'Interior concept board with a cost estimate',
  ]),
  p('travel', /travel|tour\b|tourism|ticketing|cabin\s*crew|air\s*hostess|ground\s*staff/i, 'travel and tourism', [
    'Planned itineraries to suit customer needs and budgets', 'Booked tickets, hotels and transport', 'Explained travel documents and rules to customers', 'Handled changes, cancellations and refunds',
    'Assisted passengers or guests during travel', 'Coordinated with vendors and airlines', 'Kept booking and payment records', 'Responded to enquiries by phone and message',
  ], ['Itinerary Planning', 'Ticketing', 'Customer Service', 'Communication', 'MS Office', 'Problem Solving'], [
    'Sample tour package with costing',
  ]),
  p('publicservice', /social\s*work|\bngo\b|community|field\s*investigator|programme\s*officer|extension\s*officer|counsell|fundrais/i, 'community and programme work', [
    'Visited the field and met people covered by the programme', 'Collected and checked survey or beneficiary information', 'Organised meetings, camps and awareness activities', 'Maintained programme records and reports',
    'Explained schemes and procedures to the public', 'Coordinated with officials and local representatives', 'Followed up on individual cases', 'Shared progress and problems with the supervisor',
  ], ['Community Mobilisation', 'Field Work', 'Report Writing', 'Communication', 'MS Office', 'Local Languages', 'Record Keeping'], [
    'Awareness campaign plan for a local issue', 'Simple household survey with a summary',
  ]),
  p('fitness', /fitness|\bgym\b|yoga|sports?\s*coach|beautician|hair\s*stylist|makeup/i, 'personal services and coaching', [
    'Understood each client’s goals and needs before starting', 'Delivered sessions or services safely and on time', 'Explained techniques and aftercare clearly', 'Kept appointment and client records',
    'Maintained hygiene of equipment and work area', 'Adapted the plan to the client’s comfort and ability', 'Managed supplies and reported shortages', 'Built repeat relationships with clients',
  ], ['Client Care', 'Hygiene Standards', 'Communication', 'Time Management', 'Appointment Scheduling'], [
    'Portfolio of sample work or session plans',
  ]),
  p('management', /(project|program(me)?|product|operations|general|cluster)\s*(manager|head)|\bceo\b|\bcoo\b|chief\s*(executive|operating)|scrum\s*master/i, 'management and operations', [
    'Planned work, timelines and priorities for the team', 'Tracked progress and removed blockers', 'Coordinated between departments, clients and vendors', 'Monitored budget and resource use',
    'Reviewed performance and gave feedback', 'Reported status and risks to senior management', 'Improved processes where work was delayed or repeated', 'Led meetings and recorded decisions and actions',
    'Hired and trained team members', 'Set quality standards and checked they were met',
  ], ['Project Planning', 'Team Leadership', 'Budgeting', 'Stakeholder Management', 'MS Excel', 'Reporting', 'Problem Solving', 'Communication'], [
    'Project plan with milestones and risks', 'Process improvement note with before and after steps',
  ]),
  p('computer', /computer\s*(operator|assistant)|data\s*entry|typist|back\s*office|office\s*computer|mis\s*(executive|operator)/i, 'computer operations', [
    'Maintained and updated computer-based records', 'Entered data into office systems and checked it for errors',
    'Prepared routine reports using spreadsheets', 'Managed digital files and folders so documents could be found quickly',
    'Typed letters, notices and official documents', 'Supported day-to-day administrative work with data and printouts',
    'Scanned, printed and filed office documents', 'Took regular backups of important files', 'Updated spreadsheets for stock, attendance or billing data',
    'Sent and received official emails and attachments', 'Verified entries against source documents before submission', 'Reported computer and printer faults and arranged support',
    'Updated information on online portals as instructed', 'Formatted documents and presentations for internal use', 'Kept records of incoming and outgoing correspondence', 'Retrieved files and data requested by colleagues',
  ], ['MS Excel', 'MS Word', 'Data entry', 'Typing', 'Email handling', 'File management', 'Attention to detail'], [
    'Attendance or inventory register in Excel with formulas', 'Office document templates for letters and reports', 'Digital filing system for scanned records',
  ]),
  p('software', /software|developer|programmer|full[\s-]?stack|front[\s-]?end|back[\s-]?end|web\s*(dev|designer)|android|\bios\b|devops|\bsde\b|coder/i, 'software development', [
    'Developed application features from agreed requirements', 'Fixed defects and tested the changes before release',
    'Wrote maintainable code and used version control', 'Built or consumed APIs to connect application parts',
    'Wrote database queries and updated data models', 'Took part in code reviews and applied feedback', 'Documented features and setup steps',
    'Worked with designers and testers to complete tasks', 'Investigated production issues and reported the cause', 'Estimated tasks and reported progress',
    'Added automated tests for new changes', 'Improved page or query performance where problems were found',
  ], ['JavaScript', 'Python', 'React', 'SQL', 'Git', 'Java', 'Node.js', 'HTML and CSS', 'REST APIs', 'Debugging', 'Problem Solving'], [
    'Job listing web app with search and login', 'Expense tracker with a database and charts', 'REST API with authentication and tests',
  ], {
    senior: ['Designed the technical approach for larger features', 'Reviewed code and guided other developers', 'Led the investigation of difficult defects', 'Refactored older code to make it easier to change', 'Raised technical risks early and proposed fixes'],
    lead: ['Broke requirements into development tasks and planned each sprint', 'Reviewed code and set coding standards for the team', 'Coordinated releases with testers and other teams', 'Unblocked team members on technical problems', 'Mentored developers and gave regular feedback', 'Updated stakeholders on progress and risks'],
    manager: ['Planned the engineering roadmap with product stakeholders', 'Led hiring and onboarding for the engineering team', 'Conducted performance reviews and set development goals', 'Managed team capacity, budget and delivery priorities', 'Set engineering processes and quality standards', 'Reported delivery status and risks to senior management'],
  }),
  p('itSupport', /(it|technical|desktop|system|network)\s*(support|admin|engineer|technician|executive)|hardware|help\s*desk/i, 'IT support', [
    'Set up computers, printers and user accounts', 'Diagnosed and fixed hardware and software problems', 'Installed and updated operating systems and applications',
    'Recorded support requests and followed them to closure', 'Maintained network cabling, Wi-Fi and router settings', 'Performed scheduled backups and checked they could be restored',
    'Guided users on safe and correct use of systems', 'Kept an inventory of IT equipment and licences', 'Applied security updates and antivirus checks', 'Coordinated with vendors for repairs and replacements',
  ], ['Windows', 'Networking basics', 'Troubleshooting', 'Hardware maintenance', 'Customer service', 'Documentation'], [
    'Small office network plan with IP addressing', 'IT asset register with repair history',
  ]),
  p('accounts', /account(?!\s*manager)|finance|book[\s-]?keep|billing|\btally\b|audit|payroll/i, 'accounting and finance', [
    'Recorded day-to-day accounting entries', 'Prepared and checked invoices and vouchers', 'Reconciled bank statements with the books',
    'Followed up on outstanding payments', 'Maintained ledgers and supporting documents', 'Assisted with GST data and return preparation',
    'Prepared payment and expense summaries', 'Verified bills before payment', 'Supported month-end closing tasks', 'Provided documents and schedules for audit',
    'Maintained petty cash records', 'Updated vendor and customer account details',
  ], ['Tally', 'GST', 'MS Excel', 'Financial Reporting', 'Bookkeeping', 'Bank Reconciliation', 'Invoicing', 'Attention to Detail'], [
    'Sample company books in Tally with GST invoices', 'Cash-flow and expense tracker in Excel',
  ], {
    senior: ['Reviewed entries and reconciliations prepared by colleagues', 'Prepared monthly financial statements for review', 'Handled statutory filings and related queries', 'Coordinated with auditors and resolved their observations'],
    lead: ['Allocated accounting work and checked it before closing', 'Planned the month-end closing calendar', 'Trained accounts staff on procedures', 'Escalated and resolved payment discrepancies'],
    manager: ['Managed budgets and cash-flow planning', 'Led month-end and year-end closing', 'Set internal controls and approval processes', 'Presented financial reports to management', 'Managed the accounts team and reviewed performance', 'Oversaw statutory compliance and audits'],
  }),
  p('marketing', /marketing|\bseo\b|social\s*media|brand/i, 'marketing', [
    'Planned and published social media content', 'Supported campaigns across online and offline channels', 'Wrote promotional copy for posts, emails and leaflets',
    'Tracked campaign results and shared summaries', 'Researched competitors and customer preferences', 'Coordinated with designers for creative material',
    'Maintained the content calendar', 'Responded to enquiries received through campaigns', 'Updated website content and listings', 'Organised promotional events and stalls',
  ], ['Social media marketing', 'Content writing', 'SEO basics', 'Canva', 'Market research', 'Communication'], [
    'One-month social media calendar for a local business', 'Keyword research and on-page SEO review of a website',
  ]),
  p('sales', /sales|business\s*develop|\bbde\b|relationship|field\s*officer|telecall|tele[\s-]?sales|account\s*manager/i, 'sales', [
    'Explained products and services to prospective customers', 'Followed up on leads by phone, message and visits', 'Recorded enquiries and follow-ups in sales records',
    'Prepared quotations and order details', 'Built and maintained customer relationships', 'Resolved customer questions before and after sale',
    'Visited customers or markets to find new business', 'Coordinated delivery and payment with internal teams', 'Shared daily or weekly sales updates',
    'Demonstrated products and highlighted suitable options', 'Gathered customer feedback and passed it to the team', 'Collected documents and completed order formalities',
  ], ['Communication', 'Negotiation', 'Lead follow-up', 'Customer relationship management', 'MS Excel', 'Product knowledge'], [
    'Territory visit plan with a lead tracker', 'Comparison sheet of competing products',
  ], {
    senior: ['Managed important customer accounts', 'Handled complex negotiations and objections', 'Coached newer sales staff during calls and visits', 'Planned follow-up strategy for the sales pipeline'],
    lead: ['Assigned leads and territories to the sales team', 'Reviewed daily activity and pipeline with team members', 'Joined important customer meetings with the team', 'Reported team sales progress to management'],
    manager: ['Set sales targets and plans with management', 'Forecast sales and tracked results against plan', 'Recruited, trained and reviewed the sales team', 'Managed pricing approvals and key client relationships', 'Developed dealer or channel partnerships', 'Controlled sales expenses against budget'],
  }),
  p('support', /customer\s*(support|service|care)|call\s*cent|\bbpo\b|help\s*line|voice\s*process|chat\s*process/i, 'customer support', [
    'Answered customer calls, emails or chats', 'Understood each problem and offered a suitable solution', 'Recorded every interaction in the support system',
    'Escalated unresolved cases with clear notes', 'Followed up until issues were closed', 'Explained policies, orders and account details',
    'Followed call scripts and quality guidelines', 'Handled unhappy customers calmly', 'Updated customer information accurately', 'Shared recurring complaints with the team lead',
  ], ['Communication', 'Active listening', 'Problem solving', 'Typing', 'CRM tools', 'Patience'], [
    'Help-centre article set for common questions', 'Complaint tracking sheet with status and follow-up dates',
  ]),
  p('hr', /\bhr\b|human\s*resource|recruit|talent/i, 'human resources', [
    'Posted vacancies and screened applications', 'Scheduled interviews and informed candidates', 'Maintained employee records and documents',
    'Supported joining formalities and induction', 'Updated attendance and leave records', 'Answered employee questions about policies',
    'Prepared inputs for payroll', 'Coordinated training sessions', 'Supported employee engagement activities', 'Handled exit formalities and documentation',
  ], ['Recruitment', 'MS Excel', 'Communication', 'Employee records', 'Interview coordination', 'Confidentiality'], [
    'Recruitment tracker from application to joining', 'New-employee induction checklist',
  ]),
  p('teaching', /teacher|tutor|lecturer|professor|faculty|instructor|\btgt\b|\bpgt\b|\bprt\b|principal|trainer/i, 'teaching', [
    'Planned lessons and prepared teaching material', 'Taught classes using examples suited to the students', 'Set and checked assignments and tests',
    'Tracked student progress and gave feedback', 'Maintained attendance and academic records', 'Held discussions with parents about progress',
    'Gave extra help to students who needed it', 'Organised school activities and events', 'Maintained classroom discipline and a positive environment', 'Used audio-visual or digital tools in lessons',
  ], ['Lesson Planning', 'Classroom Management', 'Communication', 'Assessment', 'MS PowerPoint', 'Digital Teaching Tools', 'Patience'], [
    'Unit lesson plan with worksheets and assessment', 'Remedial-teaching plan for a difficult topic',
  ]),
  p('design', /graphic|\bui\b|\bux\b|designer|video\s*edit|animator|illustrat/i, 'graphic design', [
    'Designed social media posts, banners and print material', 'Turned briefs into layout concepts', 'Edited and retouched photographs',
    'Applied brand colours, fonts and style rules', 'Prepared files for print and online use', 'Revised designs based on feedback',
    'Organised design files and assets', 'Coordinated with the marketing or content team', 'Created brochures, flyers and presentations', 'Edited short videos and motion graphics',
  ], ['Adobe Photoshop', 'Adobe Illustrator', 'CorelDRAW', 'Canva', 'Typography', 'Layout design', 'Creativity'], [
    'Brand identity kit for a fictional business', 'Event poster and social media set', 'App screen redesign concept',
  ]),
  p('civil', /civil|site\s*(engineer|supervisor)|construction|surveyor|quantity|draughts|drafts/i, 'civil and site work', [
    'Supervised site work against drawings', 'Checked materials and workmanship at site', 'Prepared daily progress reports', 'Took measurements and recorded quantities',
    'Coordinated with contractors and workers', 'Read and marked up construction drawings', 'Followed site safety procedures', 'Assisted with estimates and material requirements',
    'Set out levels and alignments', 'Reported delays and site issues',
  ], ['AutoCAD', 'Site supervision', 'Quantity estimation', 'Surveying', 'MS Excel', 'Safety practices'], [
    'Estimate and bar chart for a small building', 'AutoCAD plan of a residential floor',
  ]),
  p('mechanical', /mechanical|production|quality\s*(engineer|inspector|control)|manufactur|machin|fitter|welder|\bcnc\b|maintenance/i, 'production and maintenance', [
    'Operated or supervised production equipment as instructed', 'Inspected parts against drawings and standards', 'Carried out scheduled maintenance on machines',
    'Recorded output, downtime and defects', 'Followed safety and housekeeping rules', 'Read engineering drawings and work instructions',
    'Reported faults and supported repairs', 'Coordinated material availability for each shift', 'Helped find causes of repeated defects', 'Updated checklists and maintenance logs',
  ], ['Quality inspection', 'Preventive maintenance', 'Reading drawings', 'Safety practices', 'MS Excel', 'Teamwork'], [
    'Preventive maintenance schedule for a machine', 'Defect analysis of a sample production process',
  ]),
  p('electrical', /electric|wireman|lineman|solar/i, 'electrical work', [
    'Installed wiring, switches and distribution boards', 'Tested circuits and located faults', 'Repaired electrical equipment and fittings', 'Carried out preventive maintenance',
    'Followed electrical safety procedures and isolation steps', 'Read wiring diagrams', 'Recorded work done and materials used', 'Explained completed work to customers or supervisors',
  ], ['Wiring', 'Fault finding', 'Electrical safety', 'Reading circuit diagrams', 'Maintenance'], [
    'Load calculation for a small house or shop', 'Maintenance checklist for distribution boards',
  ]),
  p('health', /nurs|\bgnm\b|\banm\b|ward|care\s*(taker|giver)|medical\s*(assistant|attendant)/i, 'patient care', [
    'Provided patient care under the direction of medical staff', 'Recorded vital signs and updated patient charts', 'Gave medicines as prescribed and recorded them',
    'Followed infection control and hygiene procedures', 'Prepared patients and equipment for procedures', 'Explained care instructions to patients and families',
    'Gave a clear handover at shift change', 'Kept ward supplies stocked and reported shortages',
  ], ['Patient care', 'Record keeping', 'Infection control', 'Communication', 'Teamwork', 'First aid'], [
    'Patient education leaflet on hygiene', 'Ward supply checklist',
  ]),
  p('lab', /pharmac|lab(oratory)?\s*(technician|assistant)|microbio|chemist/i, 'laboratory and pharmacy work', [
    'Followed standard procedures for each task', 'Labelled, stored and tracked samples or stock', 'Recorded results and entries accurately', 'Cleaned and checked equipment before use',
    'Maintained stock and watched expiry dates', 'Followed safety and waste-disposal rules', 'Reported unusual results or discrepancies to the supervisor', 'Prepared materials needed for the day’s work',
  ], ['Record keeping', 'Safety practices', 'Inventory management', 'Attention to detail', 'MS Excel'], [
    'Stock and expiry tracker', 'Standard operating procedure for a routine task',
  ]),
  p('reception', /reception|front\s*(office|desk)/i, 'front office work', [
    'Welcomed visitors and directed them to the right person', 'Answered and transferred phone calls', 'Scheduled appointments and meetings', 'Maintained the visitor register',
    'Handled incoming and outgoing courier and mail', 'Responded to general enquiries', 'Kept the reception area organised', 'Updated contact and appointment records',
  ], ['Communication', 'Telephone etiquette', 'Appointment scheduling', 'MS Office', 'Organisation'], [
    'Appointment and visitor log in a spreadsheet', 'Front-desk guide for common enquiries',
  ]),
  p('logistics', /warehouse|store\s*(keeper|assistant|incharge|in-charge)|inventory|logistic|supply\s*chain|dispatch|purchase|procure/i, 'stores and supply work', [
    'Received goods and checked them against documents', 'Updated stock records for every movement', 'Arranged items so they could be located quickly', 'Prepared dispatch documents and packing',
    'Carried out regular stock counts', 'Reported shortages, damage and mismatches', 'Coordinated with transporters and vendors', 'Raised or followed up purchase requests', 'Followed safe handling and storage rules',
  ], ['Inventory management', 'MS Excel', 'Vendor coordination', 'Documentation', 'Organisation'], [
    'Stock register with reorder alerts in Excel', 'Vendor comparison sheet',
  ]),
  p('driver', /driver|delivery|rider|courier/i, 'driving and delivery', [
    'Delivered goods or passengers safely to the destination', 'Planned routes to keep to schedule', 'Checked the vehicle before each trip', 'Kept delivery, fuel and trip records',
    'Collected signatures or payments as required', 'Followed traffic and company safety rules', 'Reported vehicle faults and arranged servicing', 'Communicated delays clearly to customers or dispatch',
  ], ['Safe driving', 'Route knowledge', 'Punctuality', 'Customer service', 'Smartphone navigation'], [
    'Daily route and fuel log',
  ]),
  p('retail', /retail|cashier|shop|store\s*(executive|associate|manager)|counter|showroom/i, 'retail', [
    'Assisted customers in choosing products', 'Billed items and handled cash or digital payments', 'Arranged and restocked displays', 'Checked stock levels and reported shortages',
    'Handled returns and exchanges as per policy', 'Kept the store clean and organised', 'Tallied the cash drawer at closing', 'Informed customers about offers',
  ], ['Customer service', 'Billing software', 'Cash handling', 'Communication', 'Product display'], [
    'Daily sales and stock sheet', 'Shelf layout plan',
  ]),
  p('security', /security|guard|watchman/i, 'security work', [
    'Monitored entry and exit of people and vehicles', 'Checked identity and recorded visitors', 'Patrolled assigned areas', 'Watched CCTV and reported anything unusual',
    'Followed emergency and fire procedures', 'Maintained the duty and incident registers', 'Assisted visitors with directions', 'Secured premises at closing',
  ], ['Vigilance', 'Access control', 'CCTV monitoring', 'Communication', 'Discipline'], [
    'Visitor and incident register format',
  ]),
  p('hospitality', /chef|cook|kitchen|waiter|steward|hotel|housekeep|hospitality|barista/i, 'hospitality', [
    'Prepared or served orders as per standards', 'Followed food safety and hygiene rules', 'Kept work areas clean and ready', 'Checked supplies and informed the supervisor of shortages',
    'Welcomed guests and attended to requests', 'Coordinated with the team during busy hours', 'Handled equipment safely', 'Recorded orders, rooms or tasks accurately',
  ], ['Hygiene standards', 'Guest service', 'Teamwork', 'Time management', 'Communication'], [
    'Menu or service checklist with preparation steps',
  ]),
  p('content', /content|writer|editor|journalis/i, 'content writing', [
    'Wrote and edited content for websites or publications', 'Researched topics and checked facts', 'Followed the style guide and deadlines', 'Proofread drafts for grammar and clarity',
    'Optimised headlines and copy for search', 'Coordinated revisions with designers and reviewers', 'Published content using a content management system', 'Maintained a list of topics and due dates',
  ], ['Content writing', 'Editing', 'Proofreading', 'Research', 'SEO basics'], [
    'Portfolio of articles on one subject', 'Editorial calendar',
  ]),
  p('analyst', /analyst|analytics|data\s*scien/i, 'data and business analysis', [
    'Collected and cleaned data from different sources', 'Prepared reports and dashboards', 'Checked figures and explained changes', 'Gathered requirements from stakeholders',
    'Documented processes and findings', 'Wrote queries to extract data', 'Presented findings to the team', 'Automated repeated spreadsheet tasks',
  ], ['MS Excel', 'SQL', 'Power BI', 'Data cleaning', 'Problem solving', 'Communication'], [
    'Sales dashboard from a public dataset', 'Process map with improvement notes',
  ]),
  p('admin', /office|admin|clerk|executive\s*assistant|secretary|coordinator|operations/i, 'office administration', [
    'Handled day-to-day office correspondence', 'Maintained files, registers and records', 'Scheduled meetings and prepared related documents', 'Coordinated between departments and vendors',
    'Prepared letters, statements and reports', 'Monitored office supplies and raised requests', 'Followed up on pending approvals and tasks', 'Entered and verified information in office systems',
    'Arranged travel, events or facilities as needed', 'Answered staff and visitor queries',
  ], ['MS Office', 'Documentation', 'Communication', 'Organisation', 'Email handling', 'Time management'], [
    'Office filing and follow-up tracker', 'Meeting minutes and action-item template',
  ]),
  p('engineering', /engineer/i, 'engineering', [
    'Carried out engineering tasks to specifications', 'Prepared technical documents and reports', 'Checked work against standards', 'Supported testing and troubleshooting',
    'Coordinated with other teams on technical requirements', 'Followed safety and quality procedures', 'Recorded findings and corrective actions', 'Assisted with planning materials and schedules',
  ], ['Technical documentation', 'Problem solving', 'MS Excel', 'Teamwork'], [
    'Design and test report for a small engineering problem',
  ]),
]

export const GENERAL: RoleProfile = p('general', /$^/, '', [
  'Completed assigned daily tasks on time', 'Kept accurate records of work done', 'Coordinated with team members and supervisors', 'Followed company procedures and safety rules',
  'Reported problems and suggested solutions', 'Helped customers or colleagues with queries', 'Organised materials and information needed for the work', 'Supported the team during busy periods',
], ['Communication', 'Teamwork', 'Time management', 'Problem solving'], ['A small project that solves a problem in your field'])

export const roleByKey = (key: string) => ROLES.find(r => r.key === key) ?? GENERAL

/** Listed titles use their own family; anything typed by the candidate is matched by its words. */
export function classifyRole(title: string): string {
  const t = title.trim()
  if (!t) return GENERAL.key
  return familyOfTitle(t) ?? ROLES.find(r => r.match.test(t))?.key ?? GENERAL.key
}

export function seniorityOf(title: string): Seniority {
  const t = title.toLowerCase()
  if (/\b(intern|internship|trainee|apprentice)\b/.test(t)) return 'trainee'
  if (/\b(assistant|deputy)\s+manager\b|\b(lead|leader|supervisor|in-?charge)\b/.test(t)) return 'lead'
  if (/\brelationship\s+manager\b/.test(t)) return 'mid'
  if (/\b(manager|head|director|principal|vp|president|chief)\b/.test(t)) return 'manager'
  if (/\b(senior|sr)\b\.?/.test(t)) return 'senior'
  if (/\b(junior|jr|assistant|helper)\b/.test(t)) return 'junior'
  return 'mid'
}
