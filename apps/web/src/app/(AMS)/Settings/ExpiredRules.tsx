"use client";

import { useState } from "react";
import axios from "axios";

import MainModal from "@/components/modal/mainModal";

import {
  updateExpiredRules,
  ExpiredSchema,
  CommissionRule,
  CommissionTermRule,
} from "@repo/shared";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  useUpdateCommissionRule,
} from "@/hooks/commission/useCommission";

import CommissionTermRules from "./CommissionTermRules";

interface Props {
  rules: CommissionRule[];
  termRules: CommissionTermRule[];
}

export default function ExpiredRules({
  rules,
  termRules,
}: Props) {
  const [openModal, setOpenModal] =
    useState(false);

  // ==========================================
  // EXPIRED COMMISSION RULE
  // ==========================================

  const expiredRule = rules.find(
    (rule) =>
      rule.agentStatus === "EXPIRED"
  );

  // ==========================================
  // EXPIRED COMMISSION TERM RULES
  // ==========================================

  const expiredTermRules = expiredRule
    ? termRules.filter(
        (rule) =>
          rule.commissionRuleId ===
          expiredRule.id
      )
    : [];

  // ==========================================
  // FORM
  // ==========================================

  const form = useForm<ExpiredSchema>({
    resolver: zodResolver(
      updateExpiredRules
    ),

    defaultValues: {
      id: expiredRule?.id ?? "",

      piraRate: Number(
        expiredRule?.piraRate ?? 0
      ),
    },
  });

  // ==========================================
  // MUTATION
  // ==========================================

  const {
    mutateAsync: updateRule,
    isPending,
  } = useUpdateCommissionRule();

  // ==========================================
  // EDIT RULE
  // ==========================================

  const handleEdit = () => {
    if (!expiredRule) return;

    form.reset({
      id: expiredRule.id,

      piraRate: Number(
        expiredRule.piraRate ?? 0
      ),
    });

    setOpenModal(true);
  };

  // ==========================================
  // SUBMIT
  // ==========================================

  const onSubmit = async (
    data: ExpiredSchema
  ) => {
    try {
      await updateRule({
        id: data.id,

        piraRate: data.piraRate,
      });

      setOpenModal(false);

    } catch (error: unknown) {
      const message =
        axios.isAxiosError(error)
          ? error.response?.data?.message ??
            "Failed to update expired rule."
          : "Failed to update expired rule.";

      form.setError("root", {
        message,
      });
    }
  };

  return (
    <>
      {/* =====================================
          EXPIRED RULE HEADER
      ===================================== */}

      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-mainPrimary">
            Expired Rules
          </h3>

          <p className="text-neutralPrimary">
            Configure expired agent commissions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleEdit}
          disabled={!expiredRule || isPending}
          className="
            bg-secondary
            cursor-pointer
            hover:scale-105
            ease-in-out
            duration-150
            text-white
            px-custom-16
            py-custom-8
            rounded-lg
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          Edit Rule
        </button>
      </div>

      {/* =====================================
          EXPIRED RULE SUMMARY
      ===================================== */}

      {expiredRule && (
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
              border
              border-neutralMed
              rounded-lg
              p-custom-16
            "
          >
            <p className="text-xs text-neutralPrimary">
              PIRA Rate
            </p>

            <p className="mt-2 text-lg font-bold text-mainPrimary">
              {expiredRule.piraRate}%
            </p>
          </div>
        </div>
      )}

      {/* =====================================
          EXPIRED COMMISSION TERM RULES
      ===================================== */}

      <CommissionTermRules
        rules={expiredTermRules}
        commissionRuleId={expiredRule?.id}
      />

      {/* =====================================
          EDIT EXPIRED RULE MODAL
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
            <h2
              className="
                text-mdHeader
                font-bold
                text-mainPrimary
              "
            >
              Update Expired Rule
            </h2>

            <div className="flex flex-col gap-y-custom-8">
              <label
                htmlFor="expired-pira-rate"
                className="font-bold text-xs"
              >
                PIRA Rate (%)
              </label>

              <input
                id="expired-pira-rate"
                type="number"
                min={0}
                step="0.01"
                className="
                  bg-neutralLight
                  border
                  border-neutralMed
                  py-3
                  px-custom-16
                  rounded-lg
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

            {form.formState.errors.root && (
              <p className="text-xs text-negative">
                {
                  form.formState.errors
                    .root.message
                }
              </p>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="
                bg-mainPrimary
                text-white
                py-3
                rounded-lg
                font-bold
                cursor-pointer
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