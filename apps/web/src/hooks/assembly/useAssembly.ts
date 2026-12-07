import {
  useQuery,
  useMutation,
} from "@tanstack/react-query";

import type {
  AssemblyRecipientScope,
} from "@repo/shared";

import {
  getAssemblyRecipientsService,
  declareAssemblyService,
} from "@/services/assembly/assembly.service";

// ==========================================
// RECIPIENT FILTER
// ==========================================

type RecipientQueryFilters = {
  recipientScope: AssemblyRecipientScope;
  branchId?: string;
};

// ==========================================
// QUERY KEYS
// ==========================================

export const assemblyKeys = {
  all: ["assembly"] as const,

  recipients: (
    filters: RecipientQueryFilters
  ) =>
    [
      ...assemblyKeys.all,
      "recipients",
      filters.recipientScope,
      filters.recipientScope === "BRANCH"
        ? filters.branchId
        : null,
    ] as const,
};

// ==========================================
// GET ASSEMBLY RECIPIENTS
// ==========================================

export function useAssemblyRecipients(
  filters: RecipientQueryFilters
) {
  const {
    recipientScope,
    branchId,
  } = filters;

  const enabled =
    recipientScope === "ALL" ||
    (
      recipientScope === "BRANCH" &&
      Boolean(branchId)
    );

  return useQuery({
    queryKey:
      assemblyKeys.recipients(filters),

    queryFn: () => {
      if (recipientScope === "ALL") {
        return getAssemblyRecipientsService({
          recipientScope: "ALL",
        });
      }

      if (!branchId) {
        throw new Error(
          "Branch selection is required."
        );
      }

      return getAssemblyRecipientsService({
        recipientScope: "BRANCH",
        branchId,
      });
    },

    enabled,

    staleTime: 30 * 1000,
  });
}

// ==========================================
// DECLARE ASSEMBLY MUTATION
// ==========================================

export function useDeclareAssembly() {
  return useMutation({
    mutationFn: declareAssemblyService,

    retry: false,
  });
}