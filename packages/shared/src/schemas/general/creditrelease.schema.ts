import z from "zod";

// ==========================================
// GET AGENTS WITH CREDIT
// ==========================================

export const getAgentsWithCreditSchema = z
  .object({
    startDate: z.string().date(),
    endDate: z.string().date(),
  })
  .refine(
    (data) => data.startDate <= data.endDate,
    {
      message: "End date must not be before start date.",
      path: ["endDate"],
    }
  );

export type GetAgentsWithCreditParams = z.infer<
  typeof getAgentsWithCreditSchema
>;

// ==========================================
// CREATE CREDIT RELEASE TOKEN
// ==========================================

export const createCreditReleaseTokenSchema = z
  .object({
    agentId: z.string().trim().min(1, {
      message: "Agent ID is required.",
    }),

    releasedCredit: z
      .number()
      .positive({
        message: "Release amount must be greater than zero.",
      })
      .max(9999999999.99)
      .refine(
        (amount) =>
          /^\d+(\.\d{1,2})?$/.test(String(amount)),
        {
          message:
            "Release amount must have at most two decimal places.",
        }
      ),

    startDate: z.string().date(),

    endDate: z.string().date(),
  })
  .refine(
    (data) => data.startDate <= data.endDate,
    {
      message: "End date must not be before start date.",
      path: ["endDate"],
    }
  );