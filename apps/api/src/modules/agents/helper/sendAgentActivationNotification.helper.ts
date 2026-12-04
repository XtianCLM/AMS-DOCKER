// import { sendSmsToGateway } from "../../../services/sms/sms.services";
// import { sendAgentApprovalEmail } from "../utils/email.service";
// import { activateRegisteredAgent } from "./activateRegisteredAgent.helper";

// type AgentActivationResult = Awaited<
//   ReturnType<typeof activateRegisteredAgent>
// >;

// export const sendAgentActivationNotifications = async (
//   result: AgentActivationResult,
//   temporaryPassword: string
// ) => {
//   const {
//     agent,
//     phone,
//     isGracePeriod,
//     isNewUserAccount,
//   } = result;

//   const externalTasks: Promise<unknown>[] = [];

//   // ==========================================
//   // 1. SEND APPROVAL EMAIL
//   // ==========================================

//   if (
//     isNewUserAccount &&
//     agent.email
//   ) {
//     externalTasks.push(
//       Promise.resolve().then(() =>
//         sendAgentApprovalEmail(
//           agent.email!,
//           agent.fullName,
//           agent.username,
//           temporaryPassword
//         )
//       )
//     );
//   }

//   // ==========================================
//   // 2. SEND SMS NOTIFICATION
//   // ==========================================

//     if (phone) {
//     const accountMessage = isGracePeriod
//       ? "Your account is currently under grace period. Your first active maintenance cycle will start next month."
//       : "Your account is now active and ready to begin processing sales.";

//     let smsMessage = `
//     Your agent registration has been approved.

//     ${accountMessage}
//     `.trim();

//     // Only newly created user accounts receive
//     // a username and temporary password.

//     if (isNewUserAccount) {
//       smsMessage += `

//     Please access our website to view your credit points and account details.

//     https://jamerogroupofcompanies.site/

//     Username: ${agent.username}
//     Temporary Password: ${temporaryPassword}

//     Please log in and change your password after your first login.`;
//         }

//         externalTasks.push(
//         Promise.resolve().then(() =>
//             sendSmsToGateway(
//             phone,
//             smsMessage
//             )
//         )
//         );
//     }

//   // ==========================================
//   // 3. HANDLE EXTERNAL NOTIFICATION RESULTS
//   // ==========================================

//   const results = await Promise.allSettled(
//     externalTasks
//   );

//   results.forEach((task) => {
//     if (task.status === "rejected") {
//       console.error(
//         "AGENT ACTIVATION NOTIFICATION ERROR:",
//         task.reason
//       );
//     }
//   });
// };
import { sendSmsToGateway } from "../../../services/sms/sms.services";
import { sendAgentApprovalEmail } from "../utils/email.service";
import { activateRegisteredAgent } from "./activateRegisteredAgent.helper";

type AgentActivationResult = Awaited<
  ReturnType<typeof activateRegisteredAgent>
>;

export const sendAgentActivationNotifications = async (
  result: AgentActivationResult,
  temporaryPassword: string
) => {
  const {
    agent,
    phone,
    isGracePeriod,
    isNewUserAccount,
  } = result;

  console.log("[Agent Activation] Notification started:", {
    agentId: agent.id,
    hasPhone: Boolean(phone),
    hasEmail: Boolean(agent.email),
    isGracePeriod,
    isNewUserAccount,
  });

  const externalTasks: Promise<unknown>[] = [];

  // ==========================================
  // 1. SEND APPROVAL EMAIL
  // ==========================================

  if (isNewUserAccount && agent.email) {
    externalTasks.push(
      Promise.resolve().then(async () => {
        console.log("[Email] Sending approval email...");

        const response = await sendAgentApprovalEmail(
          agent.email!,
          agent.fullName,
          agent.username,
          temporaryPassword
        );

        console.log("[Email] Approval email completed.");

        return response;
      })
    );
  }

  // ==========================================
  // 2. SEND SMS NOTIFICATION
  // ==========================================

if (phone) {
  // ==========================================
  // 1. ACCOUNT ACTIVATION MESSAGE
  // ==========================================

  const accountMessage = isGracePeriod
    ? "Registration approved. Maintenance starts next month."
    : "Registration approved. You may now process sales.";

  const smsMessages: string[] = [accountMessage];

  // ==========================================
  // 2. NEW USER ACCOUNT MESSAGES
  // ==========================================

  if (isNewUserAccount) {
    const websiteMessage =
     "Log in to the AMS website to view your credit points."

    const credentialsMessage = [
      `User: ${agent.username}`,
      `Temp PW: ${temporaryPassword}`,
      "Change PW after login.",
    ].join("\n");

    smsMessages.push(
      credentialsMessage,
      websiteMessage
    );
  }

  // ==========================================
  // 3. SEND INDIVIDUAL SMS MESSAGES
  // ==========================================

  for (const [index, smsMessage] of smsMessages.entries()) {
    externalTasks.push(
      Promise.resolve().then(async () => {
        console.log("[SMS] Sending activation notification:", {
          agentId: agent.id,
          phoneEnding: phone.slice(-4),
          part: index + 1,
          totalParts: smsMessages.length,
          messageLength: smsMessage.length,
        });

        try {
          if (smsMessage.length > 70) {
            throw new Error(
              `SMS part ${index + 1} exceeds the 70-character limit.`
            );
          }

          const response = await sendSmsToGateway(
            phone,
            smsMessage
          );

          console.log("[SMS] Gateway request completed:", {
            agentId: agent.id,
            part: index + 1,
          });

          return response;
        } catch (error) {
          console.error("[SMS] Gateway request failed:", {
            agentId: agent.id,
            part: index + 1,
            message:
              error instanceof Error
                ? error.message
                : "Unknown SMS error",
          });

          throw error;
        }
      })
    );
  }
} else {
  console.warn("[SMS] Notification skipped: No phone number.", {
    agentId: agent.id,
  });
}

  // ==========================================
  // 3. HANDLE EXTERNAL NOTIFICATION RESULTS
  // ==========================================

  const results = await Promise.allSettled(
    externalTasks
  );

  results.forEach((task, index) => {
    if (task.status === "rejected") {
      console.error(
        "[Agent Activation] Notification failed:",
        {
          taskIndex: index,
          message:
            task.reason instanceof Error
              ? task.reason.message
              : "Unknown notification error",
        }
      );
    } else {
      console.log(
        "[Agent Activation] Notification completed:",
        {
          taskIndex: index,
        }
      );
    }
  });
};