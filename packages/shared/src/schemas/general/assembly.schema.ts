import { z } from "zod";

// ==========================================
// CONSTANTS
// ==========================================

export const ASSEMBLY_SMS_LIMIT = 100;

// ==========================================
// RECIPIENT SCOPE
// ==========================================

export const assemblyRecipientScopeSchema =
  z.enum(["ALL", "BRANCH"]);

export type AssemblyRecipientScope = z.infer<
  typeof assemblyRecipientScopeSchema
>;

// ==========================================
// RECIPIENT FILTER SCHEMA
// ==========================================

export const assemblyRecipientFilterSchema =
  z.discriminatedUnion("recipientScope", [
    z.object({
      recipientScope: z.literal("ALL"),
      branchId: z.undefined().optional(),
    }),

    z.object({
      recipientScope: z.literal("BRANCH"),
      branchId: z.string().trim().min(
        1,
        "Please select a branch."
      ),
    }),
  ]);

export type AssemblyRecipientFilter = z.infer<
  typeof assemblyRecipientFilterSchema
>;

// ==========================================
// BUILD SMS MESSAGE
// ==========================================

export function buildAssemblySms(
  assemblyDate: string,
  description: string
) {
  return `Assembly: ${assemblyDate}. ${description.trim()}`;
}

// ==========================================
// ASSEMBLY DETAILS
// ==========================================

const assemblyDetailsSchema = z.object({
  assemblyDate: z
    .string()
    .date("Please select a valid assembly date."),

  description: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(
      ASSEMBLY_SMS_LIMIT,
      "Description exceeds the character limit."
    ),
});

// ==========================================
// DECLARE ASSEMBLY SCHEMA
// ==========================================

export const declareAssemblySchema =
  assemblyRecipientFilterSchema
    .and(assemblyDetailsSchema)
    .superRefine((data, ctx) => {
      const message = buildAssemblySms(
        data.assemblyDate,
        data.description
      );

      if (message.length > ASSEMBLY_SMS_LIMIT) {
        ctx.addIssue({
          code: "custom",
          path: ["description"],
          message: `The complete SMS must not exceed ${ASSEMBLY_SMS_LIMIT} characters.`,
        });
      }

      if (/[\u0000\uD800-\uDFFF]/.test(message)) {
        ctx.addIssue({
          code: "custom",
          path: ["description"],
          message:
            "The SMS contains unsupported characters.",
        });
      }
    });

export type DeclareAssemblyPayload = z.infer<
  typeof declareAssemblySchema
>;