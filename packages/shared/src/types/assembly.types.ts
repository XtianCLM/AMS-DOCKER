import { AssemblyRecipientScope } from "../schemas/general/assembly.schema";

// ==========================================
// RECIPIENT SUMMARY
// ==========================================



export interface AssemblyRecipientSummary {
  recipientScope: AssemblyRecipientScope;

  branchId: string | null;
  branchName: string | null;

  totalAgents: number;
  totalRecipients: number;

  invalidPhoneCount: number;
  duplicatePhoneCount: number;
  skippedCount: number;
}

// ==========================================
// RECIPIENT RESPONSE
// ==========================================

export interface AssemblyRecipientResponse {
  success: boolean;
  message: string;
  data: AssemblyRecipientSummary;
}

// ==========================================
// DECLARE ASSEMBLY RESULT
// ==========================================

export interface DeclareAssemblyResult
  extends AssemblyRecipientSummary {
  assemblyDate: string;
  description: string;
  smsMessage: string;

  acceptedCount: number;
  failedCount: number;
}

// ==========================================
// DECLARE ASSEMBLY RESPONSE
// ==========================================

export interface DeclareAssemblyResponse {
  success: boolean;
  message: string;
  data: DeclareAssemblyResult;
}