export type WatchStatus =
  | "draft" | "active" | "assessing" | "alerting" | "challenged" | "appealed" | "resolved" | "archived";
export type ReportStatus =
  | "submitted" | "assessed" | "accepted" | "flagged" | "rejected" | "challenged" | "appealed" | "finalized";
export type Verdict = "" | "safe" | "monitor" | "alert" | "reject";
export type RiskLevel = "" | "low" | "medium" | "high" | "critical";

export interface Watch {
  watchId: string;
  creator: string;
  title: string;
  regionLabel: string;
  routeWaypoints: string[];
  category: string;
  riskRubric: string[];
  evidenceUrls: string[];
  minRiskScoreForAlert: number;
  maxReports: number;
  status: WatchStatus;
  createdAt: number;
  selectedAlertId: string;
  reportIds: string[];
  alertIds: string[];
  auditTrailIds: string[];
}

export interface Report {
  reportId: string;
  watchId: string;
  analyst: string;
  reportSummary: string;
  evidenceUrls: string[];
  riskScore: number;
  riskLevel: RiskLevel;
  verdict: Verdict;
  keyFindings: string[];
  uncertaintyFlags: string[];
  recommendedActions: string[];
  status: ReportStatus;
  createdAt: number;
  challengeIds: string[];
  appealIds: string[];
  rawAssessmentJson: string;
}

export interface Alert {
  alertId: string;
  watchId: string;
  reportId: string;
  publisher: string;
  riskLevel: RiskLevel;
  summary: string;
  recommendedActions: string[];
  status: "published" | "retired";
  createdAt: number;
}

export interface Challenge {
  challengeId: string;
  watchId: string;
  reportId: string;
  challenger: string;
  reason: string;
  evidenceUrls: string[];
  status: "open" | "upheld" | "dismissed";
  reviewJson: string;
  createdAt: number;
}

export interface Appeal {
  appealId: string;
  watchId: string;
  reportId: string;
  appellant: string;
  reason: string;
  evidenceUrls: string[];
  status: "open" | "accepted" | "denied";
  reviewJson: string;
  createdAt: number;
}

export interface Profile {
  address: string;
  reportsSubmitted: number;
  reportsAccepted: number;
  reportsRejected: number;
  alertsPublished: number;
  challengesWon: number;
  challengesLost: number;
  appealsWon: number;
  appealsLost: number;
  reputationScore: number;
  lastActivity: number;
}

export interface AuditRecord {
  auditId: string;
  action: string;
  actor: string;
  watchId: string;
  reportId: string;
  alertId: string;
  challengeId: string;
  appealId: string;
  summary: string;
  statusAfter: string;
  at: number;
}

export interface PublicStats {
  watches: number;
  reports: number;
  alerts: number;
  publishedAlerts: number;
  challenges: number;
  appeals: number;
  auditRecords: number;
  openChallenges: number;
  openAppeals: number;
  clock: number;
}

/** A parsed review (challenge/appeal) decision blob. */
export interface ReviewDecision {
  decision: string;
  confidence: number;
  summary: string;
  riskFlags: string[];
  changedRiskLevel?: string;
  changedFields?: string[];
  reasoningDigest: string;
}
