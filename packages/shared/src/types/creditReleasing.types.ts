export type AgentCredit = {
  id: string;
  agentCode: string;
  fullName: string;
  status: string;
  level: string;
  creditScore: number;
  amount: number | null;
  createdAt: string;
  releasableCredit: number;
  transactionCount: number;
};

export type AgentCreditResponse = {
  success: boolean;
  message: string;
  data: AgentCredit[];
};


export type UploadCreditReleaseReceiptPayload = {
  token: string;
  receipt: File;
};


export type CreditReleaseRecord = {
  id: string;
  agentId: string;
  agentName: string;
  releasedCredit: number;
  remainingCredit: number;
  receiptImg: string;
  processedById: number;
  createdAt: string;
  updatedAt: string;
};

export type UploadCreditReleaseReceiptResponse = {
  success: boolean;
  message: string;
  data: CreditReleaseRecord;
};

export type AgentCreditReleasedSocketPayload = {
  releaseId: string;
  agentId: string;
  agentName: string;
  releasedCredit: number;
  remainingCredit: number;
  processedById: number;
  createdAt: string;
};

export type CreateCreditReleaseTokenPayload = {
  agentId: string;
  releasedCredit: number;
  startDate: string;
  endDate: string;
};

export type CreditReleaseTokenData = {
  token: string;
  agentName: string;
  releasedCredit: number;
  expiresAt: string;
};

export type CreditReleaseTokenInfo = {
  agentName: string;
  releasedCredit: number;
  expiresAt: string;
};



export interface GetReleasedCreditsParams {
  page: number;
  pageSize: number;
  search?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface GetReleasedCreditsQuery {
  page?: string;
  pageSize?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}


export interface ReleasedCredit {
  id: string;
  agentId: string;
  agentName: string;
  releasedCredit: number;
  receiptImg: string | null;
  createdAt: string;

  processedBy: {
    id: number;
    username: string;
  } | null;
}

export interface ReleasedCreditFilters {
  page: number;
  pageSize: number;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface ReleasedCreditResponse {
  success: boolean;

  data: ReleasedCredit[];

  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };

  summary: {
    totalReleasedCredit: number;
  };
}


export interface ReleasedCreditLedgerTransaction {
  id: string;

  commissionType: string;

  saleAmount: number;

  commissionAmount: number;

  paymentStatus: "UNPAID" | "PAID";

  paidAt: string | null;

  createdAt: string;

  sourceAgent: {
    id: string;
    agentCode: string;
    fullName: string;
  };
}

export interface ReleasedCreditLedger {
  id: string;

  agentId: string;

  agentName: string;

  releasedCredit: number;

  startDate: string | null;

  endDate: string | null;

  createdAt: string;

  transactions: ReleasedCreditLedgerTransaction[];

  summary: {
    transactionCount: number;
    totalCommission: number;
  };
}

export interface ReleasedCreditLedgerResponse {
  success: boolean;

  data: ReleasedCreditLedger;
}