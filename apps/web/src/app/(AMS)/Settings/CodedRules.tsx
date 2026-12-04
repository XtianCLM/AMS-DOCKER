"use client";

import { useState } from "react";
import axios from "axios";

import MainModal from "@/components/modal/mainModal";
import CommissionTermRules from "./CommissionTermRules";

import {
  CodedSchema,
  updateCodedRules,
  CommissionRule,
  CommissionTermRule,
} from "@repo/shared";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  useUpdateCommissionRule,
} from "@/hooks/commission/useCommission";

interface Props {
  rules: CommissionRule[];
  termRules: CommissionTermRule[];
}

export default function CodedRules({
  rules,
  termRules,
}: Props) {
  // ==========================================
  // MODAL STATE
  // ==========================================

  const [openModal, setOpenModal] =
    useState(false);

  // ==========================================
  // RETRIEVE ACTIVE CODED RULE
  // ==========================================

  const codedRule = rules.find(
    (rule) =>
      rule.agentStatus === "ACTIVE"
  );

  // ==========================================
  // FILTER CODED COMMISSION TERM RULES
  // ==========================================

  const codedTermRules = codedRule
    ? termRules.filter(
        (rule) =>
          rule.commissionRuleId ===
          codedRule.id
      )
    : [];

  // ==========================================
  // CODED RULE FORM
  // ==========================================

  const form = useForm<CodedSchema>({
    resolver: zodResolver(
      updateCodedRules
    ),

    defaultValues: {
      id: codedRule?.id ?? "",

      sspAmount: Number(
        codedRule?.sspAmount ?? 0
      ),

      piraRate: Number(
        codedRule?.piraRate ?? 0
      ),
    },
  });

  // ==========================================
  // UPDATE COMMISSION MUTATION
  // ==========================================

  const {
    mutateAsync: updateRule,
    isPending,
  } = useUpdateCommissionRule();

  // ==========================================
  // OPEN EDIT MODAL
  // ==========================================

  const handleEditCodedRule = () => {
    if (!codedRule) return;

    form.reset({
      id: codedRule.id,

      sspAmount: Number(
        codedRule.sspAmount ?? 0
      ),

      piraRate: Number(
        codedRule.piraRate ?? 0
      ),
    });

    setOpenModal(true);
  };

  // ==========================================
  // UPDATE CODED RULE
  // ==========================================

  const onSubmit = async (
    data: CodedSchema
  ) => {
    try {
      await updateRule({
        id: data.id,

        sspAmount:
          data.sspAmount,

        piraRate:
          data.piraRate,
      });

      setOpenModal(false);

    } catch (error: unknown) {
      const message =
        axios.isAxiosError(error)
          ? error.response?.data?.message ??
            "Failed to update coded rule."
          : "Failed to update coded rule.";

      form.setError("root", {
        message,
      });
    }
  };

  return (
    <>
      {/* =====================================
          CODED RULE HEADER
      ===================================== */}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-mainPrimary">
            Coded Rules
          </h3>

          <p className="text-neutralPrimary">
            Configure coded agent commissions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleEditCodedRule}
          disabled={!codedRule || isPending}
          className="
            cursor-pointer
            rounded-lg
            bg-secondary
            px-custom-16
            py-custom-8
            text-white
            duration-150
            ease-in-out
            hover:scale-105
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          Edit Rule
        </button>
      </div>

      {/* =====================================
          CODED RULE SUMMARY
      ===================================== */}

      {codedRule && (
        <div
          className="
            mt-custom-24
            grid
            grid-cols-1
            gap-custom-16
          "
        >
          <div
            className="
              rounded-lg
              border
              border-neutralMed
              p-custom-16
            "
          >
            <p className="text-xs text-neutralPrimary">
              PIRA Rate
            </p>

            <p className="mt-2 text-lg font-bold text-mainPrimary">
              {codedRule.piraRate}%
            </p>
          </div>
        </div>
      )}

      {/* =====================================
          CODED COMMISSION TERM RULES
      ===================================== */}

      <CommissionTermRules
        rules={codedTermRules}
        commissionRuleId={codedRule?.id}
      />

      {/* =====================================
          EDIT CODED RULE MODAL
      ===================================== */}

      {openModal && (
        <MainModal
          size="md"
          onClose={() => {
            if (!isPending) {
              setOpenModal(false);
            }
          }}
        >
          <form
            onSubmit={form.handleSubmit(
              onSubmit
            )}
            className="
              flex
              flex-col
              gap-custom-16
              p-custom-24
            "
          >
            {/* MODAL HEADER */}

            <div>
              <h2
                className="
                  text-mdHeader
                  font-bold
                  text-mainPrimary
                "
              >
                Update Coded Rule
              </h2>

              <p className="mt-1 text-xs text-neutralPrimary">
                Configure the coded agent
                commission settings.
              </p>
            </div>

            {/* SSP AMOUNT */}

            <div className="flex flex-col gap-y-custom-8">
              <label
                htmlFor="coded-ssp-amount"
                className="text-xs font-bold"
              >
                SSP Amount
              </label>

              <input
                id="coded-ssp-amount"
                type="number"
                min={0}
                step="0.01"
                className="
                  rounded-lg
                  border
                  border-neutralMed
                  bg-neutralLight
                  px-custom-16
                  py-3
                "
                {...form.register(
                  "sspAmount",
                  {
                    valueAsNumber: true,
                  }
                )}
              />

              {form.formState.errors.sspAmount && (
                <p className="text-xs text-negative">
                  {
                    form.formState.errors
                      .sspAmount.message
                  }
                </p>
              )}
            </div>

            {/* PIRA RATE */}

            <div className="flex flex-col gap-y-custom-8">
              <label
                htmlFor="coded-pira-rate"
                className="text-xs font-bold"
              >
                PIRA Rate (%)
              </label>

              <input
                id="coded-pira-rate"
                type="number"
                min={0}
                step="0.01"
                className="
                  rounded-lg
                  border
                  border-neutralMed
                  bg-neutralLight
                  px-custom-16
                  py-3
                "
                {...form.register(
                  "piraRate",
                  {
                    valueAsNumber: true,
                  }
                )}
              />

              {form.formState.errors.piraRate && (
                <p className="text-xs text-negative">
                  {
                    form.formState.errors
                      .piraRate.message
                  }
                </p>
              )}
            </div>

            {/* BACKEND ERROR */}

            {form.formState.errors.root && (
              <p className="text-xs text-negative">
                {
                  form.formState.errors
                    .root.message
                }
              </p>
            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              disabled={isPending}
              className="
                cursor-pointer
                rounded-lg
                bg-mainPrimary
                py-3
                font-bold
                text-white
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {isPending
                ? "Saving..."
                : "Save Changes"}
            </button>
          </form>
        </MainModal>
      )}
    </>
  );
}