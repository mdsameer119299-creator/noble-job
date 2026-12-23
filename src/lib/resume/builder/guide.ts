/**
 * What the draft preview beside the form shows for parts not filled in yet, so a
 * first-time user can see where everything will go. Never printed or saved.
 */
import { filledEntries, filledExperience, filledProjects, orderedEducation, summaryHeading } from './content'
import type { ResumeData } from './model'
import { objectiveText, professionalText } from './summary'

export type GuideBlock = [title: string, hint: string]

export interface ResumeGuide {
  name?: string
  role?: string
  contact?: GuideBlock
  lead?: GuideBlock
  experience?: GuideBlock
  practice?: GuideBlock
  education?: GuideBlock
  skills?: GuideBlock
}

export function resumeGuide(data: ResumeData): ResumeGuide {
  const fresher = data.profile === 'fresher'
  const typed = (value: string) => !!value.trim()
  const heading = summaryHeading(data)
  return {
    name: typed(data.fullName) ? undefined : 'Your Name',
    role: typed(data.targetRole) ? undefined : 'The job you want',
    contact: [data.phone, data.email, data.location].some(typed) ? undefined
      : ['Contact', 'Your mobile number and email (step 2).'],
    lead: professionalText(data) || objectiveText(data) ? undefined
      : [heading, typed(data.targetRole) && heading === 'Professional Summary'
        ? 'Written for you once you add a job in step 4.'
        : 'Written for you once you choose the job you want (step 1).'],
    experience: fresher || filledExperience(data).length ? undefined
      : ['Work Experience', 'Your jobs appear here. Add them in step 4.'],
    practice: !fresher || filledProjects(data).length || filledEntries(data.internships).length ? undefined
      : ['Internships and Projects', 'Optional. Add them in step 4.'],
    education: orderedEducation(data).length ? undefined : ['Education', 'Add your qualification in step 3.'],
    skills: typed(data.skills) ? undefined : ['Skills', 'Choose your skills in step 5.'],
  }
}
