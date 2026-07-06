// ── Auth ──────────────────────────────────────────────────────────────────────
export type Role = 'ADMIN' | 'COORDINATOR' | 'PROVIDER' | 'REQUESTER' | 'DONOR';

export interface AuthResponse {
  token: string;
  userId: number;
  email: string;
  fullName: string;
  role: Role;
  emailVerified: boolean;
}

// ── Enums ─────────────────────────────────────────────────────────────────────
export type CrisisType = 'NATURAL_DISASTER' | 'WAR' | 'POLITICAL_INSTABILITY' | 'DISEASE_OUTBREAK' | 'FAMINE' | 'OTHER';
export type CrisisStatus = 'ACTIVE' | 'CONTAINED' | 'RESOLVED' | 'ARCHIVED';
export type Severity = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type NeedCategory = 'MEDICAL' | 'RESCUE' | 'CONSTRUCTION' | 'FIREFIGHTING' | 'LOGISTICS' | 'WATER_SANITATION' | 'FOOD' | 'SHELTER' | 'POWER_ENERGY' | 'COMMUNICATIONS' | 'PSYCHOSOCIAL' | 'OTHER';
export type Urgency = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RequestStatus = 'OPEN' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'CLOSED';
export type ResourceCategory = 'MEDICAL_EQUIPMENT' | 'MEDICINE' | 'VEHICLE' | 'HEAVY_MACHINERY' | 'TOOLS' | 'WATER' | 'FOOD' | 'SHELTER' | 'POWER_GENERATOR' | 'COMMUNICATION_GEAR' | 'PROTECTIVE_GEAR' | 'OTHER';
export type DonationType = 'MONETARY' | 'GOODS';
export type DonationStatus = 'PLEDGED' | 'RECEIVED' | 'ALLOCATED' | 'DISTRIBUTED' | 'CANCELLED';
export type ApplicationStatus = 'SUBMITTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
export type DeploymentStatus = 'PENDING' | 'APPROVED' | 'DEPLOYED' | 'COMPLETED' | 'CANCELLED';

// ── Domain responses ──────────────────────────────────────────────────────────
export type VerificationTier = 'SELF_REPORTED' | 'PLATFORM_VERIFIED' | 'PARTNER_VERIFIED';

export interface Crisis {
  id: number;
  name: string;
  type: CrisisType;
  severity: Severity;
  status: CrisisStatus;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  startedOn: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  verified: boolean;
}

export interface HelpRequest {
  id: number;
  crisisId: number | null;
  crisisName: string | null;
  requesterId: number | null;
  title: string;
  category: NeedCategory;
  urgency: Urgency;
  status: RequestStatus;
  description: string | null;
  quantityNeeded: number;
  quantityFulfilled: number;
  requiredSkills: string[];
  location: string | null;
}

export interface Provider {
  id: number;
  userId: number | null;
  displayName: string;
  categories: NeedCategory[];
  skills: string[];
  capacity: number;
  available: boolean;
  location: string | null;
  bio: string | null;
  ratingAvg: number;
  ratingCount: number;
  verificationTier: VerificationTier;
  linkedinUrl: string | null;
  licenseNumber: string | null;
}

export interface Donation {
  id: number;
  donorId: number;
  type: DonationType;
  status: DonationStatus;
  amount: number | null;
  currency: string | null;
  itemName: string | null;
  itemCategory: ResourceCategory | null;
  quantity: number | null;
  unit: string | null;
  crisisId: number | null;
  helpRequestId: number | null;
  distributedByTeamId: number | null;
  note: string | null;
  impactReportedAt: string | null;
  impactSummary: string | null;
}

export interface TransparencyStats {
  totalDonationsCount: number;
  totalDonationsAmount: number;
  currency: string;
  pledgedCount: number;
  receivedCount: number;
  allocatedCount: number;
  distributedCount: number;
  activeCrisesCount: number;
  openHelpRequestsCount: number;
  deployedProvidersCount: number;
  topCrises: Array<{
    crisisId: number;
    crisisName: string;
    donationCount: number;
    totalAmount: number;
  }>;
}

export interface Application {
  id: number;
  helpRequestId: number;
  providerId: number;
  providerName: string;
  status: ApplicationStatus;
  message: string | null;
  proposedCapacity: number;
}

export interface ContactOrganization {
  name: string;
  type: 'UN_AGENCY' | 'NATIONAL_SOCIETY' | 'INTERNATIONAL_NGO' | 'GOVERNMENT_CLUSTER';
  role: string;
  website: string | null;
  email: string | null;
  phone: string | null;
  donateUrl: string | null;
  relevance: string | null;
}

export interface CrisisContacts {
  organizations: ContactOrganization[];
  coordinationNote: string | null;
  aiPowered: boolean;
}

export interface Deployment {
  id: number;
  helpRequestId: number;
  providerId: number | null;
  teamId: number | null;
  status: DeploymentStatus;
  notes: string | null;
  deployedAt: string | null;
  completedAt: string | null;
}

export interface ProviderTrust {
  trustScore: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  tier: 'TRUSTED' | 'PROMISING' | 'UNVERIFIED' | 'CAUTION';
  summary: string;
  positiveSignals: string[];
  concerns: string[];
  aiPowered: boolean;
}

export interface Review {
  id: number;
  deploymentId: number;
  providerId: number;
  authorId: number;
  rating: number;
  comment: string | null;
}

// ── News / AI ─────────────────────────────────────────────────────────────────
export interface NewsEvent {
  id: string;
  headline: string;
  summary: string | null;
  sourceUrl: string | null;
  location: string | null;
  crisisType: string | null;
  severity: string | null;
  resourcesNeeded: string[];
  skillsNeeded: string[];
  professionsNeeded: string[];
  estimatedAffected: number;
  relatedCrisisId: number | null;
  applyUrl: string;
  donateUrl: string;
  publishedAt: string;
}
