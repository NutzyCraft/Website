export type UserRole = 'CLIENT' | 'FREELANCER' | 'ADMIN';

export interface SyncResponse {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isNew: boolean;
}

export interface UserSummaryDTO {
  id: number;
  fullName: string;
  email?: string | null;
  profilePictureUrl?: string | null;
  deletedAt?: string | null;
}

export interface UserProfileDTO {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  companyName?: string | null;
  industry?: string | null;
  profileImage?: string | null;
}

export type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface FreelancerDTO {
  id: number;
  title?: string | null;
  bio?: string | null;
  hourlyRate?: number | null;
  profileImage?: string | null;
  bannerImage?: string | null;
  skills: string[];
  languages?: string | null;
  workStyle?: string | null;
  rating?: number | null;
  kycVerified?: boolean;
  user?: UserSummaryDTO | null;
}

export interface FreelancerMyProfileDTO extends FreelancerDTO {
  bankName?: string | null;
  bankBranchCode?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  kycStatus?: KycStatus;
  kycDocumentType?: string | null;
  kycDocumentNumber?: string | null;
  kycSubmittedAt?: string | null;
  kycReviewedAt?: string | null;
  kycRejectionReason?: string | null;
  kycBannerDismissed?: boolean;
}

export interface ClientPublicDTO {
  id: number;
  companyName?: string | null;
  industry?: string | null;
  website?: string | null;
  contactPerson?: string | null;
  billingAddress?: string | null;
  description?: string | null;
  profileImage?: string | null;
  bannerImage?: string | null;
  user?: UserSummaryDTO | null;
}

export interface ClientProfileDTO {
  client: ClientPublicDTO;
  totalHires: number;
  totalSpent: number;
  memberSince: number;
  rating: number;
}

export interface JobDTO {
  id: number;
  title: string;
  description?: string | null;
  category?: string | null;
  budget?: number | null;
  duration?: string | null;
  status: string;
  postedAt?: string | null;
  client?: UserSummaryDTO | null;
  freelancer?: UserSummaryDTO | null;
  proposalCount?: number;
  currentStep?: number | null;
  timelineLabels?: string | null;
  attachments?: string | null;
  ratingForClient?: number | null;
  ratingForFreelancer?: number | null;
  reviewForClient?: string | null;
  reviewForFreelancer?: string | null;
}

export interface JobWithProposalsDTO {
  id: number;
  title: string;
  description?: string | null;
  category?: string | null;
  budget?: number | null;
  duration?: string | null;
  status: string;
  postedAt?: string | null;
  proposalCount: number;
  attachments?: string | null;
}

export interface Proposal {
  id: number;
  job: JobDTO;
  freelancer: UserSummaryDTO;
  bidAmount: number;
  deliveryTime: string;
  coverLetter: string;
  status: string;
  attachments?: string | null;
  createdAt: string;
}

export interface Milestone {
  id: number;
  title: string;
  description?: string | null;
  amount?: number | null;
  status: string;
  dueDate?: string | null;
  createdBy?: string | null;
  createdByEmail?: string | null;
}

export interface SharedFileItem {
  id: number;
  fileName: string;
  downloadUrl: string;
  uploaderName?: string | null;
  size: number;
  uploadedAt: string;
}

export interface ConversationDTO {
  userId: number;
  name: string;
  lastMessage: string;
  lastMessageTime: string;
}

export interface MessageResponse {
  id: string;
  content: string;
  timestamp: string;
  sender: {
    id: number;
    email: string;
    fullName: string;
  };
  receiverId: number;
  read: boolean;
}

export interface PresenceResponse {
  online: boolean;
  lastSeenSecondsAgo: number | null;
}

export interface NotificationDTO {
  id: number;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  read: boolean;
  createdAt?: string;
  date?: string;
}

export interface Transaction {
  id: number;
  description: string;
  amount: number;
  type: 'INBOUND_BANK_TRANSFER' | 'INBOUND_PAYHERE' | 'OUTBOUND_MANUAL';
  status: 'PENDING' | 'PROCESSING' | 'SETTLED' | 'RECEIVED';
  date: string;
  milestoneId?: number | null;
  freelancerId?: number | null;
}

export interface PortfolioItem {
  title: string;
  description?: string | null;
  techStack?: string | null;
  imageUrl?: string | null;
  link?: string | null;
}

export interface FreelancerPortfolioItem {
  id: number;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  projectUrl?: string | null;
  techStack?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientDashboardDTO {
  activeJobs: number;
  totalHires: number;
  totalSpent: number;
  jobViews: number;
  activeProjects: JobDTO[];
  recentMessages: ConversationDTO[];
}

export interface FreelancerStatsDTO {
  totalEarnings: number;
  completedJobs: number;
  activeJobs: number;
  rating: number;
  activeOrders: JobDTO[];
  recentMessages: ConversationDTO[];
  recommendedJobs: JobDTO[];
  kycStatus?: KycStatus;
  kycVerified?: boolean;
  kycRejectionReason?: string | null;
  kycSubmittedAt?: string | null;
  kycReviewedAt?: string | null;
  kycBannerDismissed?: boolean;
}

export interface AdminUserDTO {
  id: number;
  name: string;
  email: string;
  role: string;
  joinedAt: string;
  active: boolean;
}

export interface AdminJobDTO {
  id: number;
  title: string;
  clientName: string;
  freelancerName: string;
  value: number;
  status: string;
  clientUserId?: number | null;
  freelancerUserId?: number | null;
}

export interface DashboardStatsDTO {
  totalUsers: number;
  activeJobs: number;
  revenue: number;
  openDisputes: number;
  pendingKycCount?: number;
  recentUsers: AdminUserDTO[];
  recentActivities: NotificationDTO[];
}

export interface AdminKycDTO {
  freelancerId: number;
  userId?: number | null;
  freelancerName: string;
  freelancerEmail?: string | null;
  title?: string | null;
  kycStatus: KycStatus;
  documentType?: string | null;
  documentNumber?: string | null;
  documentUrl?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
}

export interface AdminTransactionItemDTO {
  id: number;
  description: string;
  userName: string;
  amount: number;
  status: string;
  date: string;
  type: 'INBOUND_BANK_TRANSFER' | 'INBOUND_PAYHERE' | 'OUTBOUND_MANUAL';
}

export interface PendingPayoutDTO {
  transactionId: number;
  freelancerName: string;
  freelancerEmail: string;
  bankName: string;
  bankBranchCode: string;
  bankAccountName: string;
  bankAccountNumber: string;
  amount: number;
  currency: string;
  milestoneDescription: string;
  queuedAt: string;
  status: 'PENDING' | 'PROCESSING';
}

export interface AdminFinanceDTO {
  totalRevenue: number;
  pendingPayouts: number;
  commissionEarnings: number;
  recentTransactions: AdminTransactionItemDTO[];
  pendingPayoutQueue: PendingPayoutDTO[];
  pendingInboundPayments?: AdminTransactionItemDTO[];
}

export interface AdminDisputeDTO {
  id: number;
  clientName: string;
  freelancerName: string;
  issue: string;
  status: 'OPEN' | 'RESOLVED';
  date: string;
}

export interface AdminSupportDTO {
  id: number;
  senderName: string;
  role: string;
  subject: string;
  status: 'OPEN' | 'RESOLVED';
  date: string;
}

export interface SystemSettingsDTO {
  siteName: string;
  supportEmail: string;
  platformFee: string;
  maintenanceMode: string;
}

export interface DeletedUserItem {
  id: number;
  email: string;
  fullName: string;
  role: string;
  deletedAt?: string | null;
  daysSinceDeletion: number;
}

export interface PayHereCheckoutParams {
  merchantId: string;
  orderId: string;
  items: string;
  amount: string;
  currency: string;
  hash: string;
  custom1: string;
  custom2: string;
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
  live: boolean | string;
}
