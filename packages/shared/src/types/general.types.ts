export interface CompanyOption {
  companyCode: string;
  companyName: string;
}

export interface CreateBranchPayload {
  branchCode: string;
  companyId: string;
  location: string;
}

export interface CreateCompanyPayload {
  companyCode: string;
  companyName: string;
}


export interface GetBranchParams{
  search?: string;
  limit?: number;
  page?: number;
}

export interface BranchSetting {
  location: string;
  branchCode:string;
  companyName:string;
}

export interface BranchesResponse {
  data: BranchSetting[];

  total: number;

  page: number;

  limit: number;

  totalPages: number;
}

export interface GetCompanyParams{
  search? : string;
  limit?: number;
  page? : number;
}

export interface CompanySetting {
  companyCode: string;
  companyName: string;
}
export interface CompanyResponse {
  data: CompanySetting[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}


export type CompanyActionPayload =
  | {
      actionType: "EDIT";
      companyName: string;
    }
  | {
      actionType: "DELETE";
    };
    
export type UpdateCompanyParams =
  | {
      companyCode: string;
      actionType: "EDIT";
      payload: {
        companyName: string;
      };
    }
  | {
      companyCode: string;
      actionType: "DELETE";
      payload?: never;
    };

export interface UpdateBranchPayload {
  companyName: string;
  location?: string | null;
}

export interface UpdateBranchParams {
  branchCode: string;
  payload: UpdateBranchPayload;
}

export interface DeleteBranchParams {
  branchCode: string;
}

export interface DeleteUserParams {
  userId: number;
}


export interface UserSetting {
  id: number;

  name: string | null;

  username: string;

  email: string | null;

  isActive: boolean;
}

export interface GetUsersParams{
  search?: string;
  limit?: number;
  page?: number;
  status?: string;
}

export interface GetUserResponse{
  data: UserSetting[];

  total: number;

  page: number;

  limit: number;

  totalPages: number;

}



export interface CommissionTermRule {
  id: string;
  commissionRuleId: string;

  minTerm: number;
  maxTerm: number;

  minimumAmount: number | string;
  additionalAmount: number | string;

  isActive: boolean;
}

export interface CommissionRule {
  id: string;

  accountType: string;

  agentStatus: string;

  formulaType: string;

  sspAmount: number;

  piraRate: number;

  isActive: boolean;

  createdAt: string;

  updatedAt: string;

  termRules?: CommissionTermRule[];
}


export interface UpdateCommissionTermRule {
  id: string;

  minTerm: number;
  maxTerm: number;

  minimumAmount: number;
  additionalAmount: number;

  isActive: boolean;
}


export interface CreateCommissionTermRule {
  commissionRuleId: string;

  minTerm: number;

  maxTerm: number;

  minimumAmount: number;

  additionalAmount: number;

  isActive: boolean;
}

export interface OverrideCommissionRule {
  id: string;

  receiverLevel: string;

  sourceLevel: string;

  amount: number;

  isActive: boolean;

  createdAt: string;

  updatedAt: string;
}

export interface CommissionSettingsResponse {
  // users: UserSetting[];

  commissionRules: CommissionRule[];

  overrideRules: OverrideCommissionRule[];

  commissionTermRules: CommissionTermRule[];
}

export interface RoleOption {
  id:number;
  name:string;
}

export interface GetRolesApiResponse {
  success: boolean;
  data: RoleOption[];
}

export interface BranchOption {
    id: string;
    branchName: string;
    branchCode:string;
    companyName:string;
}

export interface GetBranchesResponse {
    success: boolean;
    data: BranchOption[];
}

export interface DateRange {
    startDate: string;
    endDate: string;
  };



export type EligibleAgentOption = {
  id: string;
  agentCode: string;
  fullName: string;
  level: string;
  status: string;
};

export type SearchEligibleAgentsResponse = {
  data: EligibleAgentOption[];
};





// General Settings 


export type OverrideRulePayload = {
  receiverLevel: string;
  sourceLevel: string;
  amount: number;
};



