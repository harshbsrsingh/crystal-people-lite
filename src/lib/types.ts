export type UserRole = 'manager' | 'employee';

export interface EmployeeProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  department: string;
  location: string;
  passcode: string;
}

export interface MonthlyReview {
  id: string;
  employee_id: string;
  employee_name: string;
  manager_id: string;
  manager_name: string;
  review_month: string; // YYYY-MM
  output_quality: number; // 1-5
  attendance: number; // 1-5
  teamwork: number; // 1-5
  overall_score: number; // rounded 2 decimals
  comment: string;
  ai_coaching_used: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReviewSubmissionInput {
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  ai_coaching_used?: boolean;
}

export interface CoachFeedbackResult {
  alignmentStatus: 'aligned' | 'score_comment_gap' | 'too_vague';
  headline: string;
  observations: string[];
  suggestedComment: string;
  nextMonthAction: string;
  provider: string;
}

export interface EmployeeTrajectoryBrief {
  headline: string;
  strengths: string[];
  focusArea: {
    dimension: 'Output Quality' | 'Attendance' | 'Teamwork' | 'Consistency';
    summary: string;
    concreteSteps: string[];
  };
  trajectorySummary: string;
  provider: string;
}

export interface TeamPulseResult {
  month: string;
  executiveSummary: string;
  attentionSignals: Array<{
    employeeId: string;
    employeeName: string;
    signal: string;
    recommendedAction: string;
  }>;
  topMomentum: Array<{
    employeeId: string;
    employeeName: string;
    highlight: string;
  }>;
  departmentThemes: string[];
  provider: string;
}
