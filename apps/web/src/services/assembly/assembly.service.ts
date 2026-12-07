

import api from "@/lib/axios";
import type {
  AssemblyRecipientFilter,
  AssemblyRecipientResponse,
  BodDashboardFilterOptionsResponse,
  DeclareAssemblyPayload,
  DeclareAssemblyResponse,
} from "@repo/shared";

// ==========================================
// GET ASSEMBLY RECIPIENTS
// ==========================================

export async function getAssemblyRecipientsService(
  filters: AssemblyRecipientFilter
) {
  const response =
    await api.get<AssemblyRecipientResponse>(
      "/assembly/recipients",
      {
        params: {
          recipientScope:
            filters.recipientScope,

          branchId:
            filters.recipientScope === "BRANCH"
              ? filters.branchId
              : undefined,
        },
      }
    );

  return response.data;
}

// ==========================================
// DECLARE ASSEMBLY
// ==========================================

export async function declareAssemblyService(
  payload: DeclareAssemblyPayload
) {
  const response =
    await api.post<DeclareAssemblyResponse>(
      "/assembly/declare",
      payload
    );

  return response.data;
}


export const getBodDashboardFilterOptionsService =
  async (): Promise<BodDashboardFilterOptionsResponse> => {

    const response =
      await api.get<BodDashboardFilterOptionsResponse>(
        "/bod-dashboard/filter-options"
      );

    return response.data;
  };