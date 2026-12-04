"use client";

import { useId, useState } from "react";
import axios from "axios";

import { Plus, Trash2 } from "lucide-react";

import MainModal from "@/components/modal/mainModal";

import {
  CommissionTermRule,
  CommissionTermRuleFormSchema,
  commissionTermRuleFormSchema,
} from "@repo/shared";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  useCreateCommissionTermRule,
  useDeleteCommissionTermRule,
  useUpdateCommissionTermRule,
} from "@/hooks/general/useGeneral";

// ==========================================
// PROPS
// ==========================================

interface Props {
  rules: CommissionTermRule[];

  commissionRuleId: string | undefined;
}

// ==========================================
// MODAL STATE
// ==========================================

type ModalState =
  | {
      mode: "create";
    }
  | {
      mode: "edit";
      ruleId: string;
    }
  | null;

// ==========================================
// DEFAULT FORM VALUES
// ==========================================

const defaultValues: CommissionTermRuleFormSchema = {
  minTerm: 1,

  maxTerm: 1,

  minimumAmount: 0,

  additionalAmount: 0,

  isActive: true,
};

// ==========================================
// CURRENCY FORMATTER
// ==========================================

const formatCurrency = (
  amount: number | string
) => {
  return Number(amount).toLocaleString(
    "en-PH",
    {
      style: "currency",

      currency: "PHP",

      minimumFractionDigits: 2,

      maximumFractionDigits: 2,
    }
  );
};

// ==========================================
// COMPONENT
// ==========================================

export default function CommissionTermRules({
  rules,
  commissionRuleId,
}: Props) {
  const fieldId = useId();

  const [modal, setModal] =
    useState<ModalState>(null);

    // ==========================================
    // DELETE MODAL STATE
    // ==========================================

    const [selectedDeleteRule, setSelectedDeleteRule] =
    useState<CommissionTermRule | null>(null);

    const [deleteError, setDeleteError] =
    useState<string | null>(null);

  // ==========================================
  // SORT TERM RULES
  // ==========================================

  const sortedRules = [...rules].sort(
    (a, b) =>
      a.minTerm - b.minTerm ||
      a.maxTerm - b.maxTerm
  );

  // ==========================================
  // FORM
  // ==========================================

  const form =
    useForm<CommissionTermRuleFormSchema>({
      resolver: zodResolver(
        commissionTermRuleFormSchema
      ),

      defaultValues,
    });

  const { errors } = form.formState;

  // ==========================================
  // CREATE MUTATION
  // ==========================================

  const {
    mutateAsync: createTermRule,

    isPending: isCreating,
  } = useCreateCommissionTermRule();

  // ==========================================
  // UPDATE MUTATION
  // ==========================================

  const {
    mutateAsync: updateTermRule,

    isPending: isUpdating,
  } = useUpdateCommissionTermRule();


  const {
    mutateAsync: deleteTermRule,

    isPending: isDeleting,
    } = useDeleteCommissionTermRule();

    const isPending =
    isCreating ||
    isUpdating ||
    isDeleting;




  // ==========================================
  // OPEN CREATE MODAL
  // ==========================================

  const handleAdd = () => {
    if (!commissionRuleId || isPending) {
      return;
    }

    form.reset(defaultValues);

    setModal({
      mode: "create",
    });
  };

  // ==========================================
  // OPEN EDIT MODAL
  // ==========================================

  const handleEdit = (
    rule: CommissionTermRule
  ) => {
    if (isPending) return;

    form.reset({
      minTerm: rule.minTerm,

      maxTerm: rule.maxTerm,

      minimumAmount: Number(
        rule.minimumAmount
      ),

      additionalAmount: Number(
        rule.additionalAmount
      ),

      isActive: rule.isActive,
    });

    setModal({
      mode: "edit",

      ruleId: rule.id,
    });
  };



    // ==========================================
    // OPEN DELETE CONFIRMATION
    // ==========================================

    const handleDelete = (
    rule: CommissionTermRule
    ) => {
    if (isPending) return;

    setDeleteError(null);

    setSelectedDeleteRule(rule);
    };

    // ==========================================
    // CLOSE DELETE CONFIRMATION
    // ==========================================

    const handleCloseDelete = () => {
    if (isDeleting) return;

    setSelectedDeleteRule(null);

    setDeleteError(null);
    };

    // ==========================================
    // CONFIRM DELETE
    // ==========================================

    const handleConfirmDelete = async () => {
    if (
        !selectedDeleteRule ||
        isPending
    ) {
        return;
    }

    try {
        setDeleteError(null);

        await deleteTermRule(
        selectedDeleteRule.id
        );

        setSelectedDeleteRule(null);

    } catch (error: unknown) {
        const message =
        axios.isAxiosError(error)
            ? error.response?.data?.message ??
            "Failed to delete commission term rule."
            : "Failed to delete commission term rule.";

        setDeleteError(message);
    }
    };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleClose = () => {
    if (isPending) return;

    setModal(null);

    form.reset(defaultValues);
  };

  // ==========================================
  // SUBMIT FORM
  // ==========================================

  const onSubmit = async (
    data: CommissionTermRuleFormSchema
  ) => {
    if (!modal || isPending) return;

    try {
      // ======================================
      // CREATE MODE
      // ======================================

      if (modal.mode === "create") {
        if (!commissionRuleId) {
          form.setError("root", {
            message:
              "Parent commission rule not found.",
          });

          return;
        }

        await createTermRule({
          commissionRuleId,

          ...data,
        });
      }

      // ======================================
      // EDIT MODE
      // ======================================

      if (modal.mode === "edit") {
        await updateTermRule({
          id: modal.ruleId,

          ...data,
        });
      }

      // ======================================
      // RESET AND CLOSE
      // ======================================

      setModal(null);

      form.reset(defaultValues);

    } catch (error: unknown) {
      const fallbackMessage =
        modal.mode === "create"
          ? "Failed to create commission term rule."
          : "Failed to update commission term rule.";

      const message =
        axios.isAxiosError(error)
          ? error.response?.data?.message ??
            fallbackMessage
          : fallbackMessage;

      form.setError("root", {
        message,
      });
    }
  };

  return (
    <>
      {/* =====================================
          COMMISSION TERM RULES SECTION
      ===================================== */}

      <div
        className="
          mt-custom-24
          border-t
          border-neutralMed
          pt-custom-24
        "
      >
        {/* ===================================
            HEADER
        =================================== */}

        <div
          className="
            flex
            flex-col
            gap-3
            sm:flex-row
            sm:items-center
            sm:justify-between
          "
        >
          <div>
            <h3 className="font-bold text-mainPrimary">
              Commission Term Rules
            </h3>

            <p className="text-neutralPrimary">
              Configure minimum and additional
              commission amounts based on loan terms.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={
              !commissionRuleId || isPending
            }
            className="
              inline-flex
              items-center
              justify-center
              gap-2
              rounded-lg
              bg-positive
              px-custom-16
              py-custom-8
              text-white
              cursor-pointer
              duration-150
              ease-in-out
              hover:scale-105
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <Plus size={16} />

            Add Rule
          </button>
        </div>

        {/* ===================================
            TERM RULES TABLE
        =================================== */}

        <div className="mt-custom-24 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-white text-body">
              <tr className="text-neutralPrimary">
                <th className="px-custom-24 py-5 text-left font-semibold">
                  Loan Term
                </th>

                <th className="px-custom-24 py-5 text-left font-semibold">
                  Min Amount
                </th>

                <th className="px-custom-24 py-5 text-left font-semibold">
                  Add Amount
                </th>

                <th className="px-custom-24 py-5 text-center font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {sortedRules.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="
                      px-6
                      py-10
                      text-center
                      text-neutralPrimary
                    "
                  >
                    No commission term rules found.
                  </td>
                </tr>
              ) : (
                sortedRules.map((rule) => (
                  <tr
                    key={rule.id}
                    className="
                      text-body
                      text-neutralPrimary
                      odd:bg-neutralLight
                    "
                  >
                    {/* LOAN TERM */}

                    <td className="whitespace-nowrap px-6 py-4 font-semibold">
                      {rule.minTerm === rule.maxTerm
                        ? `${rule.minTerm} ${
                            rule.minTerm === 1
                              ? "month"
                              : "months"
                          }`
                        : `${rule.minTerm} - ${rule.maxTerm} months`}

                      {!rule.isActive && (
                        <span className="ml-2 text-xs font-normal text-negative">
                          Inactive
                        </span>
                      )}
                    </td>

                    {/* MINIMUM AMOUNT */}

                    <td className="whitespace-nowrap px-6 py-4 font-semibold">
                      {formatCurrency(
                        rule.minimumAmount
                      )}
                    </td>

                    {/* ADDITIONAL AMOUNT */}

                    <td className="whitespace-nowrap px-6 py-4 font-semibold">
                      {formatCurrency(
                        rule.additionalAmount
                      )}
                    </td>

                    {/* =====================================
                        ACTIONS
                    ===================================== */}

                    <td className="px-6 py-4">
                    <div className="flex justify-center gap-2">

                        {/* EDIT BUTTON */}

                        <button
                        type="button"
                        onClick={() =>
                            handleEdit(rule)
                        }
                        disabled={isPending}
                        className="
                            rounded-lg
                            bg-secondary
                            px-custom-16
                            py-custom-8
                            text-xs
                            font-semibold
                            text-white
                            cursor-pointer
                            hover:opacity-90
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                        >
                        Edit
                        </button>

                        {/* DELETE BUTTON */}

                        <button
                        type="button"
                        onClick={() =>
                            handleDelete(rule)
                        }
                        disabled={isPending}
                        className="
                            rounded-lg
                            bg-negative
                            px-custom-16
                            py-custom-8
                            text-xs
                            font-semibold
                            text-white
                            cursor-pointer
                            hover:opacity-90
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                        >
                        Delete
                        </button>

                    </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================
          CREATE / EDIT TERM RULE MODAL
      ===================================== */}

      {modal && (
        <MainModal
          size="md"
          onClose={handleClose}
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
            {/* =================================
                MODAL HEADER
            ================================= */}

            <div>
              <h2 className="text-mdHeader font-bold text-mainPrimary">
                {modal.mode === "create"
                  ? "Add Commission Term Rule"
                  : "Update Commission Term Rule"}
              </h2>

              <p className="mt-1 text-xs text-neutralPrimary">
                {modal.mode === "create"
                  ? "Create a new commission configuration for a loan term range."
                  : "Update the commission configuration for the selected loan term range."}
              </p>
            </div>

            {/* =================================
                TERM RANGE
            ================================= */}

            <div className="grid grid-cols-2 gap-custom-16">
              {/* MINIMUM TERM */}

              <div className="flex flex-col gap-y-custom-8">
                <label
                  htmlFor={`${fieldId}-min-term`}
                  className="font-bold text-xs"
                >
                  Minimum Term
                </label>

                <input
                  id={`${fieldId}-min-term`}
                  type="number"
                  min={1}
                  step={1}
                  className="
                    w-full
                    bg-neutralLight
                    border
                    border-neutralMed
                    py-3
                    px-custom-16
                    rounded-lg
                  "
                  {...form.register(
                    "minTerm",
                    {
                      valueAsNumber: true,
                    }
                  )}
                />

                {errors.minTerm && (
                  <p className="text-xs text-negative">
                    {errors.minTerm.message}
                  </p>
                )}
              </div>

              {/* MAXIMUM TERM */}

              <div className="flex flex-col gap-y-custom-8">
                <label
                  htmlFor={`${fieldId}-max-term`}
                  className="font-bold text-xs"
                >
                  Maximum Term
                </label>

                <input
                  id={`${fieldId}-max-term`}
                  type="number"
                  min={1}
                  step={1}
                  className="
                    w-full
                    bg-neutralLight
                    border
                    border-neutralMed
                    py-3
                    px-custom-16
                    rounded-lg
                  "
                  {...form.register(
                    "maxTerm",
                    {
                      valueAsNumber: true,
                    }
                  )}
                />

                {errors.maxTerm && (
                  <p className="text-xs text-negative">
                    {errors.maxTerm.message}
                  </p>
                )}
              </div>
            </div>

            {/* =================================
                MINIMUM AMOUNT
            ================================= */}

            <div className="flex flex-col gap-y-custom-8">
              <label
                htmlFor={`${fieldId}-minimum-amount`}
                className="font-bold text-xs"
              >
                Minimum Amount
              </label>

              <input
                id={`${fieldId}-minimum-amount`}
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
                  "minimumAmount",
                  {
                    valueAsNumber: true,
                  }
                )}
              />

              {errors.minimumAmount && (
                <p className="text-xs text-negative">
                  {errors.minimumAmount.message}
                </p>
              )}
            </div>

            {/* =================================
                ADDITIONAL AMOUNT
            ================================= */}

            <div className="flex flex-col gap-y-custom-8">
              <label
                htmlFor={`${fieldId}-additional-amount`}
                className="font-bold text-xs"
              >
                Additional Amount
              </label>

              <input
                id={`${fieldId}-additional-amount`}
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
                  "additionalAmount",
                  {
                    valueAsNumber: true,
                  }
                )}
              />

              {errors.additionalAmount && (
                <p className="text-xs text-negative">
                  {errors.additionalAmount.message}
                </p>
              )}
            </div>

            {/* =================================
                ACTIVE STATUS
            ================================= */}

            <label
              className="
                flex
                items-center
                gap-3
                cursor-pointer
                rounded-lg
                border
                border-neutralMed
                p-custom-16
              "
            >
              <input
                type="checkbox"
                className="
                  h-4
                  w-4
                  cursor-pointer
                  accent-mainPrimary
                "
                {...form.register("isActive")}
              />

              <div>
                <p className="text-sm font-semibold text-mainPrimary">
                  Active Rule
                </p>

                <p className="text-xs text-neutralPrimary">
                  Enable this commission term rule.
                </p>
              </div>
            </label>

            {/* =================================
                BACKEND ERROR
            ================================= */}

            {errors.root && (
              <div
                role="alert"
                className="
                  rounded-lg
                  border
                  border-red-200
                  bg-red-50
                  p-3
                  text-xs
                  text-negative
                "
              >
                {errors.root.message}
              </div>
            )}

            {/* =================================
                MODAL ACTIONS
            ================================= */}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                className="
                  rounded-lg
                  border
                  border-neutralMed
                  px-custom-16
                  py-3
                  font-semibold
                  text-neutralPrimary
                  cursor-pointer
                  hover:bg-neutralLight
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending}
                className="
                  flex-1
                  rounded-lg
                  bg-mainPrimary
                  px-custom-16
                  py-3
                  font-bold
                  text-white
                  cursor-pointer
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {isPending
                  ? modal.mode === "create"
                    ? "Creating..."
                    : "Saving..."
                  : modal.mode === "create"
                    ? "Create Rule"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        </MainModal>
      )}


        {/* =========================================
            DELETE COMMISSION TERM RULE MODAL
        ========================================= */}

        {selectedDeleteRule && (
        <MainModal
            size="md"
            onClose={handleCloseDelete}
        >
            <div
            className="
                flex
                flex-col
                gap-custom-24
                p-custom-24
            "
            >
            {/* =====================================
                MODAL HEADER
            ===================================== */}

            <div className="flex items-start gap-custom-16">

                <div
                className="
                    flex
                    h-12
                    w-12
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-red-100
                    text-negative
                "
                >
                <Trash2 size={22} />
                </div>

                <div>
                <h2
                    className="
                    text-mdHeader
                    font-bold
                    text-mainPrimary
                    "
                >
                    Delete Commission Term Rule
                </h2>

                <p
                    className="
                    mt-1
                    text-sm
                    text-neutralPrimary
                    "
                >
                    Are you sure you want to delete
                    this commission term rule?
                </p>
                </div>

            </div>

            {/* =====================================
                SELECTED RULE DETAILS
            ===================================== */}

            <div
                className="
                flex
                flex-col
                gap-custom-16
                rounded-lg
                border
                border-neutralMed
                bg-neutralLight
                p-custom-16
                "
            >
                {/* LOAN TERM */}

                <div className="flex justify-between gap-4">
                <span className="text-sm text-neutralPrimary">
                    Loan Term
                </span>

                <span className="font-semibold text-mainPrimary">
                    {selectedDeleteRule.minTerm ===
                    selectedDeleteRule.maxTerm
                    ? `${selectedDeleteRule.minTerm} ${
                        selectedDeleteRule.minTerm === 1
                            ? "month"
                            : "months"
                        }`
                    : `${selectedDeleteRule.minTerm} - ${selectedDeleteRule.maxTerm} months`}
                </span>
                </div>

                {/* MINIMUM AMOUNT */}

                <div className="flex justify-between gap-4">
                <span className="text-sm text-neutralPrimary">
                    Minimum Amount
                </span>

                <span className="font-semibold text-mainPrimary">
                    {formatCurrency(
                    selectedDeleteRule.minimumAmount
                    )}
                </span>
                </div>

                {/* ADDITIONAL AMOUNT */}

                <div className="flex justify-between gap-4">
                <span className="text-sm text-neutralPrimary">
                    Additional Amount
                </span>

                <span className="font-semibold text-mainPrimary">
                    {formatCurrency(
                    selectedDeleteRule.additionalAmount
                    )}
                </span>
                </div>

            </div>

            {/* =====================================
                WARNING MESSAGE
            ===================================== */}

            <div
                className="
                rounded-lg
                border
                border-red-200
                bg-red-50
                p-custom-16
                "
            >
                <p className="text-xs font-semibold text-negative">
                This action cannot be undone.
                </p>

                <p className="mt-1 text-xs text-negative">
                Deleting this rule may affect future
                commission calculations for the
                selected loan term range.
                </p>
            </div>

            {/* =====================================
                BACKEND ERROR
            ===================================== */}

            {deleteError && (
                <div
                role="alert"
                className="
                    rounded-lg
                    border
                    border-red-200
                    bg-red-50
                    p-3
                    text-xs
                    text-negative
                "
                >
                {deleteError}
                </div>
            )}

            {/* =====================================
                MODAL ACTIONS
            ===================================== */}

            <div className="flex justify-end gap-3">

                <button
                type="button"
                onClick={handleCloseDelete}
                disabled={isDeleting}
                className="
                    rounded-lg
                    border
                    border-neutralMed
                    px-custom-16
                    py-3
                    font-semibold
                    text-neutralPrimary
                    cursor-pointer
                    hover:bg-neutralLight
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
                >
                Cancel
                </button>

                <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="
                    flex
                    items-center
                    justify-center
                    gap-2
                    rounded-lg
                    bg-negative
                    px-custom-16
                    py-3
                    font-bold
                    text-white
                    cursor-pointer
                    hover:opacity-90
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
                >
                <Trash2 size={16} />

                {isDeleting
                    ? "Deleting..."
                    : "Delete Rule"}
                </button>

            </div>
            </div>
        </MainModal>
        )}
    </>
  );
}