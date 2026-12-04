import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createCreditReleaseTokenService,
  getAgentCredits,
  getCreditReleaseTokenService,
  getReleasedCreditLedgerService,
  getReleasedCreditsService,
  uploadCreditReleaseReceiptService,
} from "@/services/creditReleasing/creditReleasing.service";
import { GetAgentsWithCreditParams, ReleasedCreditFilters } from "@repo/shared";

export const creditReleasingKeys = {
  all: ["agent-credits"] as const,
  list: () => [...creditReleasingKeys.all, "list"] as const,
};

// GET AGENTS WITH CREDIT
export function useAgentCredits({
  startDate,
  endDate,
}: GetAgentsWithCreditParams) {
  return useQuery({
    queryKey: [
      ...creditReleasingKeys.list(),
      startDate,
      endDate,
    ],

    queryFn: () =>
      getAgentCredits({
        startDate,
        endDate,
      }),

    enabled:
      Boolean(startDate) &&
      Boolean(endDate) &&
      startDate <= endDate,

    staleTime: 30 * 1000,
  });
}
// UPLOAD CREDIT RELEASE RECEIPT
export function useCreateCreditReleaseToken() {
  return useMutation({
    mutationFn: createCreditReleaseTokenService,
  });
}

export function useCreditReleaseToken(token: string) {
  return useQuery({
    queryKey: ["credit-release-token", token],
    queryFn: () => getCreditReleaseTokenService(token),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useUploadCreditReleaseReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadCreditReleaseReceiptService,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: creditReleasingKeys.all,
      });
    },
  });
}

export function useReleasedCredits(
  filters: ReleasedCreditFilters
) {
  return useQuery({
    queryKey: [
      "released-credits",
      filters.page,
      filters.pageSize,
      filters.search,
      filters.startDate,
      filters.endDate,
    ],

    queryFn: () =>
      getReleasedCreditsService(filters),

    placeholderData: keepPreviousData,
  });
}

export function useReleasedCreditLedger(
  releaseId: string
) {
  return useQuery({
    queryKey: [
      "released-credit-ledger",
      releaseId,
    ],

    queryFn: () =>
      getReleasedCreditLedgerService(releaseId),

    enabled: Boolean(releaseId),

    staleTime: 60 * 1000,
  });
}