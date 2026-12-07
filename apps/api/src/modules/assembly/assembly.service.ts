import {
  assemblyRecipientFilterSchema,
  declareAssemblySchema,
  buildAssemblySms,
} from "@repo/shared";

import type {
  AssemblyRecipientFilter,
  AssemblyRecipientSummary,
  DeclareAssemblyPayload,
  DeclareAssemblyResult,
} from "@repo/shared";
import { findAssemblyBranchRepo, getAssemblyAgentsRepo } from "./repository/assembly.repository";
import { sendSmsToGateway } from "../../services/sms/sms.services";



// ==========================================
// RECIPIENT TYPE
// ==========================================

type AssemblySmsRecipient = {
  agentId: string;
  agentCode: string;
  fullName: string;
  phone: string;
};

// ==========================================
// NORMALIZE MOBILE NUMBER
// ==========================================

function normalizeMobileNumber(
  value: string | null | undefined
): string | null {
  if (!value) return null;

  const cleaned = value
    .trim()
    .replace(/[\s()-]/g, "");

  // 09123456789 -> +639123456789

  if (/^09\d{9}$/.test(cleaned)) {
    return `+63${cleaned.slice(1)}`;
  }

  // 639123456789 -> +639123456789

  if (/^639\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // 9123456789 -> +639123456789

  if (/^9\d{9}$/.test(cleaned)) {
    return `+63${cleaned}`;
  }

  // International format

  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  return null;
}

// ==========================================
// PREPARE ASSEMBLY RECIPIENTS
// ==========================================

async function prepareAssemblyRecipients(
  filters: AssemblyRecipientFilter
) {
  const validatedFilters =
    assemblyRecipientFilterSchema.parse(filters);

  // ==========================================
  // VALIDATE SELECTED BRANCH
  // ==========================================

  let branchId: string | null = null;

  let branchName: string | null = null;

  if (
    validatedFilters.recipientScope === "BRANCH"
  ) {
    const branch = await findAssemblyBranchRepo(
      validatedFilters.branchId
    );

    if (!branch) {
      throw new Error(
        "Selected branch was not found."
      );
    }

    branchId = branch.branchCode;

    branchName = branch.branchCode;
  }

  // ==========================================
  // FETCH AGENTS
  // ==========================================

  const agents = await getAssemblyAgentsRepo(
    validatedFilters
  );

  // ==========================================
  // PREPARE UNIQUE PHONE NUMBERS
  // ==========================================

  const recipients = new Map<
    string,
    AssemblySmsRecipient
  >();

  let invalidPhoneCount = 0;

  let duplicatePhoneCount = 0;

  for (const agent of agents) {
    // Use primary telephone first.
    // Use SecondaryTel only if primary is invalid.

    const phone =
      normalizeMobileNumber(agent.telephone) ??
      normalizeMobileNumber(agent.SecondaryTel);

    if (!phone) {
      invalidPhoneCount++;
      continue;
    }

    // Avoid sending the same announcement
    // multiple times to the same phone number.

    if (recipients.has(phone)) {
      duplicatePhoneCount++;
      continue;
    }

    recipients.set(phone, {
      agentId: agent.id,
      agentCode: agent.agentCode,
      fullName: agent.fullName,
      phone,
    });
  }

  const recipientList = Array.from(
    recipients.values()
  );

  // ==========================================
  // RECIPIENT SUMMARY
  // ==========================================

  const summary: AssemblyRecipientSummary = {
    recipientScope:
      validatedFilters.recipientScope,

    branchId,

    branchName,

    totalAgents: agents.length,

    totalRecipients: recipientList.length,

    invalidPhoneCount,

    duplicatePhoneCount,

    skippedCount:
      invalidPhoneCount + duplicatePhoneCount,
  };

  return {
    summary,
    recipients: recipientList,
  };
}

// ==========================================
// GET ASSEMBLY RECIPIENT COUNT
// ==========================================

export async function getAssemblyRecipientsService(
  filters: AssemblyRecipientFilter
): Promise<AssemblyRecipientSummary> {
  const { summary } =
    await prepareAssemblyRecipients(filters);

  return summary;
}

// ==========================================
// DECLARE ASSEMBLY
// ==========================================

export async function declareAssemblyService(
  payload: DeclareAssemblyPayload
): Promise<DeclareAssemblyResult> {
  // ==========================================
  // VALIDATE PAYLOAD
  // ==========================================

  const validatedPayload =
    declareAssemblySchema.parse(payload);

  const {
    assemblyDate,
    description,
  } = validatedPayload;

  // ==========================================
  // BUILD SMS MESSAGE
  // ==========================================

  const smsMessage = buildAssemblySms(
    assemblyDate,
    description
  );

  // ==========================================
  // PREPARE RECIPIENTS
  // ==========================================

  const filters: AssemblyRecipientFilter =
    validatedPayload.recipientScope === "BRANCH"
      ? {
          recipientScope: "BRANCH",
          branchId: validatedPayload.branchId,
        }
      : {
          recipientScope: "ALL",
        };

  const {
    summary,
    recipients,
  } = await prepareAssemblyRecipients(filters);

  if (recipients.length === 0) {
    throw new Error(
      "No eligible SMS recipients were found."
    );
  }

  // ==========================================
  // SEND SMS IN BATCHES
  // ==========================================

  const BATCH_SIZE = 5;

  let acceptedCount = 0;

  let failedCount = 0;

  for (
    let index = 0;
    index < recipients.length;
    index += BATCH_SIZE
  ) {
    const batch = recipients.slice(
      index,
      index + BATCH_SIZE
    );

    const results = await Promise.allSettled(
      batch.map((recipient) =>
        sendSmsToGateway(
          recipient.phone,
          smsMessage
        )
      )
    );

    results.forEach((result, resultIndex) => {
      if (result.status === "fulfilled") {
        acceptedCount++;
      } else {
        failedCount++;

        console.error(
          "[ASSEMBLY SMS] Submission failed:",
          {
            agentId:
              batch[resultIndex].agentId,

            agentCode:
              batch[resultIndex].agentCode,
          }
        );
      }
    });
  }

  // ==========================================
  // RETURN RESULT
  // ==========================================

  return {
    ...summary,

    assemblyDate,

    description,

    smsMessage,

    acceptedCount,

    failedCount,
  };
}