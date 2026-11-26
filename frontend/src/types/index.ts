export type ApplicationStatus =
  | 'Wishlist'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Selected'
  | 'Rejected'
  | 'Withdrawn'

export type JobApplication = {
  id: string
  jobTitle: string
  companyName: string
  location: string
  employmentType: string
  applicationDate: string
  status: ApplicationStatus
  jobUrl?: string
  notes?: string
}
