import { z } from "zod";

export const updateExpiredRules = z.object({

  id: z.string(),
  piraRate: z
    .number({
      required_error: "PIRA Rate is required",
    })
    .int("PIRA Rate must be a whole number")
    .min(0, "PIRA Rate cannot be negative")
    .max(100, "PIRA Rate cannot exceed 100%"),
});

export type ExpiredSchema =
  z.infer<typeof updateExpiredRules>;


export const updateCodedRules = z.object({

  id: z.string(),

  sspAmount: z
    .number({
      required_error: "SSP Amount is required",
    })
    .min(0, "SSP Amount cannot be negative"),

  piraRate: z
    .number({
      required_error: "PIRA Rate is required",
    })
    .int("PIRA Rate must be a whole number")
    .min(0, "PIRA Rate cannot be negative")
    .max(100, "PIRA Rate cannot exceed 100%"),
});

export type CodedSchema =
  z.infer<typeof updateCodedRules>;

// ==========================================
// COMMON COMMISSION TERM RULE FIELDS
// ==========================================

const commissionTermRuleFields = z.object({
  minTerm: z.number()
    .int()
    .min(1),

  maxTerm: z.number()
    .int()
    .min(1),

  minimumAmount: z.number()
    .min(0),

  additionalAmount: z.number()
    .min(0),

  isActive: z.boolean(),
});

// ==========================================
// COMMON TERM RANGE VALIDATION
// ==========================================

const validateTermRange = (
  data: {
    minTerm: number;
    maxTerm: number;
  }
) => data.maxTerm >= data.minTerm;

const termRangeError = {
  message:
    "Maximum term must be greater than or equal to minimum term.",

  path: ["maxTerm"],
};

// ==========================================
// CREATE COMMISSION TERM RULE
// ==========================================

export const createCommissionTermRuleSchema =
  commissionTermRuleFields
    .extend({
      commissionRuleId: z.string().min(1),
    })
    .refine(
      validateTermRange,
      termRangeError
    );

// ==========================================
// UPDATE COMMISSION TERM RULE
// ==========================================

export const updateCommissionTermRuleSchema =
  commissionTermRuleFields
    .extend({
      id: z.string().min(1),
    })
    .refine(
      validateTermRange,
      termRangeError
    );

// ==========================================
// REUSABLE FRONTEND FORM SCHEMA
// ==========================================

export const commissionTermRuleFormSchema =
  commissionTermRuleFields.refine(
    validateTermRange,
    termRangeError
  );

export const deleteCommissionTermRuleSchema =
  z.object({
    id: z.string().min(1),
  });





// ==========================================
// SCHEMA TYPES
// ==========================================

export type CreateCommissionTermRuleSchema =
  z.infer<typeof createCommissionTermRuleSchema>;

export type CommissionTermRuleSchema =
  z.infer<typeof updateCommissionTermRuleSchema>;

export type CommissionTermRuleFormSchema =
  z.infer<typeof commissionTermRuleFormSchema>;

export type DeleteCommissionTermRuleSchema =
  z.infer<typeof deleteCommissionTermRuleSchema>;


