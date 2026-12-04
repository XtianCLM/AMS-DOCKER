import api from "@/lib/axios";
import type { AgentCreditResponse, CreateCreditReleaseTokenPayload, CreditReleaseTokenData, CreditReleaseTokenInfo, GetAgentsWithCreditParams, ReleasedCreditFilters, ReleasedCreditLedgerResponse, ReleasedCreditResponse, UploadCreditReleaseReceiptPayload, UploadCreditReleaseReceiptResponse } from "@repo/shared";

export async function getAgentCredits({
  startDate,
  endDate,
}: GetAgentsWithCreditParams): Promise<AgentCreditResponse> {
  const res = await api.get<AgentCreditResponse>(
    "/agent-credits/credit-releasing",
    {
      params: {
        startDate,
        endDate,
      },
    }
  );

  return res.data;
}

export async function createCreditReleaseTokenService(
  payload: CreateCreditReleaseTokenPayload
) {
  const response = await api.post<{
    success: boolean;
    data: CreditReleaseTokenData;
  }>("/agent-credits/release-token", payload);

  return response.data;
}

export async function getCreditReleaseTokenService(
  token: string
) {
  const response = await api.get<{
    success: boolean;
    data: CreditReleaseTokenInfo;
  }>(
    `/agent-credits/release-token/${encodeURIComponent(token)}`
  );

  return response.data;
}

export async function uploadCreditReleaseReceiptService({
  token,
  receipt,
}: {
  token: string;
  receipt: File;
}) {
  const formData = new FormData();

  formData.append("receipt", receipt);

  const response = await api.post(
    `/agent-credits/release-token/${encodeURIComponent(token)}/receipt`,
    formData
  );

  return response.data;
}

export async function getReleasedCreditsService(
  filters: ReleasedCreditFilters
) {
  const response =
    await api.get<ReleasedCreditResponse>(
      "/agent-credits/agent-credit-releases",
      {
        params: {
          page: filters.page,
          pageSize: filters.pageSize,

          search:
            filters.search || undefined,

          startDate:
            filters.startDate || undefined,

          endDate:
            filters.endDate || undefined,
        },
      }
    );

  return response.data;
}

export async function getReleasedCreditLedgerService(
  releaseId: string
) {
  const response =
    await api.get<ReleasedCreditLedgerResponse>(
      `/agent-credits/agent-credit-releases/${encodeURIComponent(
        releaseId
      )}/ledger`
    );

  return response.data;
}