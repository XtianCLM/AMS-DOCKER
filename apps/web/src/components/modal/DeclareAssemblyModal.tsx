"use client";

import { useState } from "react";
import Image from "next/image";

import {
  CalendarDays,
  Users,
  Building2,
  MessageSquareText,
  Send,
  LoaderCircle,
} from "lucide-react";

import MainModal from "@/components/modal/mainModal";
import BranchSelect from "@/components/ui/BranchSelect";
import SweetAlert from "@/components/modal/Swal";

import { getErrorMessage } from "@/components/helper/errorHelper";

import {
  ASSEMBLY_SMS_LIMIT,
  buildAssemblySms,
  declareAssemblySchema,
} from "@repo/shared";

import {
  useAssemblyRecipients,
  useDeclareAssembly,
} from "@/hooks/assembly/useAssembly";

// ==========================================
// PROPS
// ==========================================

type Props = {
  onClose: () => void;
};

type RecipientScope = "ALL" | "BRANCH";

// ==========================================
// COMPONENT
// ==========================================

export default function DeclareAssemblyModal({
  onClose,
}: Props) {
  // ==========================================
  // STATES
  // ==========================================

  const [recipientScope, setRecipientScope] =
    useState<RecipientScope>("ALL");

  const [branchId, setBranchId] =
    useState("");

  const [assemblyDate, setAssemblyDate] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [formError, setFormError] =
    useState("");

  // ==========================================
  // RECIPIENTS
  // ==========================================

  const {
    data: recipients,
    isFetching: isFetchingRecipients,
    isError: isRecipientsError,
  } = useAssemblyRecipients({
    recipientScope,
    branchId:
      recipientScope === "BRANCH"
        ? branchId
        : undefined,
  });

  // ==========================================
  // MUTATION
  // ==========================================

  const {
    mutateAsync: declareAssembly,
    isPending: isDeclaring,
  } = useDeclareAssembly();

  // ==========================================
  // RECIPIENT SUMMARY
  // ==========================================

  const recipientData = recipients?.data;

  const totalAgents =
    recipientData?.totalAgents ?? 0;

  const totalRecipients =
    recipientData?.totalRecipients ?? 0;

  const hasValidScope =
    recipientScope === "ALL" ||
    Boolean(branchId);

  // ==========================================
  // SMS CHARACTER LIMIT
  // ==========================================

  const smsPrefix = buildAssemblySms(
    assemblyDate || "YYYY-MM-DD",
    ""
  );

  const descriptionLimit = Math.max(
    ASSEMBLY_SMS_LIMIT - smsPrefix.length,
    0
  );

  const smsMessage = buildAssemblySms(
    assemblyDate || "YYYY-MM-DD",
    description
  );

  const smsLength = smsMessage.length;

  const isOverLimit =
    smsLength > ASSEMBLY_SMS_LIMIT;

  // ==========================================
  // VALIDATION
  // ==========================================

  const canSubmit =
    hasValidScope &&
    Boolean(assemblyDate) &&
    Boolean(description.trim()) &&
    !isOverLimit &&
    totalRecipients > 0 &&
    !isFetchingRecipients &&
    !isRecipientsError &&
    !isDeclaring;

  // ==========================================
  // CHANGE RECIPIENT SCOPE
  // ==========================================

  const handleScopeChange = (
    scope: RecipientScope
  ) => {
    setRecipientScope(scope);
    setBranchId("");
    setFormError("");
  };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleClose = () => {
    if (isDeclaring) return;

    onClose();
  };

  // ==========================================
  // DECLARE ASSEMBLY
  // ==========================================

  const handleDeclareAssembly = () => {
    if (!canSubmit) return;

    setFormError("");

    const parsed = declareAssemblySchema.safeParse({
      recipientScope,

      branchId:
        recipientScope === "BRANCH"
          ? branchId
          : undefined,

      assemblyDate,

      description: description.trim(),
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ??
          "Please verify the assembly details."
      );

      return;
    }

    SweetAlert.confirmationAlert(
      "Declare Assembly?",
      `This announcement will be submitted for SMS sending to ${totalRecipients} recipient(s). Do you want to continue?`,

      async () => {
        try {
          await declareAssembly(parsed.data);

          onClose();

          SweetAlert.successAlert(
            "Assembly Declared",
            "The assembly announcement request has been processed. Check the recipient records for individual SMS statuses."
          );
        } catch (error) {
          SweetAlert.errorAlert(
            "Declaration Failed",
            getErrorMessage(error)
          );
        }
      }
    );
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <MainModal
      size="md"
      onClose={handleClose}
      disableEscClose={isDeclaring}
      showCloseButton={false}
    >
      <div className="flex flex-col">

        {/* ==================================
            HEADER
        ================================== */}

        <div
          className="
            flex
            w-full
            items-center
            justify-between
            rounded-t-xl
            bg-mainPrimary
            px-custom-32
            py-custom-16
          "
        >
          <Image
            src="/images/AMSLOGO.svg"
            alt="JameroGroupOfCompanies"
            width={160}
            height={160}
            priority
          />

          <MessageSquareText
            size={24}
            className="text-white"
          />
        </div>

        {/* ==================================
            MODAL CONTENT
        ================================== */}

        <div
          className="
            flex
            flex-col
            gap-custom-24
            px-custom-32
            py-custom-24
          "
        >
          {/* TITLE */}

          <div className="space-y-1">
            <h1 className="text-mdHeader font-bold text-mainPrimary">
              Declare Assembly
            </h1>

            <p className="text-sm text-neutralPrimary">
              Create an assembly announcement and notify
              selected agents through SMS.
            </p>
          </div>

          {/* ==================================
              RECIPIENT SCOPE
          ================================== */}

          <div className="flex flex-col gap-custom-8">
            <label className="text-xs font-bold text-neutralPrimary">
              Send Announcement To
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

              {/* ALL AGENTS */}

              <button
                type="button"
                disabled={isDeclaring}
                aria-pressed={recipientScope === "ALL"}
                onClick={() =>
                  handleScopeChange("ALL")
                }
                className={`
                  flex
                  items-center
                  gap-3
                  rounded-xl
                  border
                  p-custom-16
                  text-left
                  cursor-pointer
                  transition-colors
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                  ${
                    recipientScope === "ALL"
                      ? "border-mainPrimary bg-mainPrimary/5"
                      : "border-neutralMed bg-white hover:bg-neutralLight"
                  }
                `}
              >
                <Users
                  size={22}
                  className="shrink-0 text-mainPrimary"
                />

                <div>
                  <p className="text-sm font-bold text-mainPrimary">
                    All Agents
                  </p>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Across all branches
                  </p>
                </div>
              </button>

              {/* SPECIFIC BRANCH */}

              <button
                type="button"
                disabled={isDeclaring}
                aria-pressed={recipientScope === "BRANCH"}
                onClick={() =>
                  handleScopeChange("BRANCH")
                }
                className={`
                  flex
                  items-center
                  gap-3
                  rounded-xl
                  border
                  p-custom-16
                  text-left
                  cursor-pointer
                  transition-colors
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                  ${
                    recipientScope === "BRANCH"
                      ? "border-mainPrimary bg-mainPrimary/5"
                      : "border-neutralMed bg-white hover:bg-neutralLight"
                  }
                `}
              >
                <Building2
                  size={22}
                  className="shrink-0 text-mainPrimary"
                />

                <div>
                  <p className="text-sm font-bold text-mainPrimary">
                    Specific Branch
                  </p>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Agents of selected branch
                  </p>
                </div>
              </button>

            </div>
          </div>

          {/* ==================================
              BRANCH SELECTION
          ================================== */}

          {recipientScope === "BRANCH" && (
            <div className="flex flex-col gap-custom-8">
              <label className="text-xs font-bold text-neutralPrimary">
                Select Branch
              </label>

              <fieldset disabled={isDeclaring}>
                <BranchSelect
                  value={branchId}
                  onChange={(branch) => {
                    if (isDeclaring) return;

                    setBranchId(branch.branchCode);
                    setFormError("");
                  }}
                />
              </fieldset>
            </div>
          )}

          {/* ==================================
              RECIPIENT SUMMARY
          ================================== */}

          {hasValidScope && (
            <div
              className="
                rounded-xl
                border
                border-neutralMed
                bg-neutralLight
                p-custom-16
              "
            >
              <div className="mb-3 flex items-center gap-2">
                <Users
                  size={16}
                  className="text-mainPrimary"
                />

                <h3 className="text-sm font-bold text-mainPrimary">
                  Recipient Summary
                </h3>
              </div>

              {isFetchingRecipients ? (
                <div className="flex items-center justify-center gap-2 py-4">
                  <LoaderCircle
                    size={18}
                    className="animate-spin text-mainPrimary"
                  />

                  <span className="text-sm text-neutralPrimary">
                    Fetching recipients...
                  </span>
                </div>
              ) : isRecipientsError ? (
                <p className="py-3 text-xs text-negative">
                  Unable to retrieve SMS recipients.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">

                  <div className="rounded-lg bg-white p-3">
                    <p className="text-xs text-neutralPrimary">
                      Total Agents
                    </p>

                    <p className="mt-1 text-xl font-bold text-mainPrimary">
                      {totalAgents.toLocaleString()}
                    </p>
                  </div>

                  <div className="rounded-lg bg-white p-3">
                    <p className="text-xs text-neutralPrimary">
                      SMS Recipients
                    </p>

                    <p className="mt-1 text-xl font-bold text-positive">
                      {totalRecipients.toLocaleString()}
                    </p>
                  </div>

                </div>
              )}

              {!isFetchingRecipients &&
                !isRecipientsError &&
                totalRecipients === 0 && (
                  <p className="mt-3 text-xs text-negative">
                    No eligible SMS recipients were found.
                  </p>
                )}
            </div>
          )}

          {/* ==================================
              ASSEMBLY DATE
          ================================== */}


        <div className="flex flex-col gap-custom-8">
        <label
            htmlFor="assembly-date"
            className="text-xs font-bold text-neutralPrimary"
        >
            Assembly Date
        </label>

        <input
            id="assembly-date"
            type="date"
            value={assemblyDate}
            disabled={isDeclaring}
            onChange={(event) => {
            setAssemblyDate(event.target.value);
            setFormError("");
            }}
            className="
            block
            w-full
            rounded-lg
            border
            border-neutralMed
            bg-neutralLight
            px-custom-16
            py-3
            text-sm
            text-mainPrimary
            outline-none
            transition-colors
            focus:border-mainPrimary
            disabled:opacity-50
            "
            style={{
            minHeight: "48px",
            }}
        />
        </div>

          {/* ==================================
              DESCRIPTION
          ================================== */}

          <div className="flex flex-col gap-custom-8">
            <div className="flex items-center justify-between">
              <label
                htmlFor="assembly-description"
                className="text-xs font-bold text-neutralPrimary"
              >
                Assembly Description
              </label>

              <span
                className={`
                  text-xs
                  ${
                    description.length >= descriptionLimit
                      ? "font-semibold text-negative"
                      : "text-neutralPrimary"
                  }
                `}
              >
                {description.length}/{descriptionLimit}
              </span>
            </div>

            <textarea
              id="assembly-description"
              value={description}
              disabled={isDeclaring}
              maxLength={descriptionLimit}
              rows={4}
              placeholder="Enter assembly details, venue, and time..."
              onChange={(event) => {
                setDescription(event.target.value);
                setFormError("");
              }}
              className="
                w-full
                resize-none
                rounded-lg
                border
                border-neutralMed
                bg-neutralLight
                p-custom-16
                text-sm
                text-mainPrimary
                outline-none
                transition-colors
                placeholder:text-neutralPrimary
                focus:border-mainPrimary
                disabled:opacity-50
              "
            />

            <p className="text-xs text-neutralPrimary">
              Keep the announcement short. The assembly
              date is automatically included in the SMS.
            </p>
          </div>

          {/* ==================================
              SMS PREVIEW
          ================================== */}

          <div
            className="
              flex
              flex-col
              gap-3
              rounded-xl
              border
              border-neutralMed
              p-custom-16
            "
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquareText
                  size={18}
                  className="text-mainPrimary"
                />

                <h3 className="text-sm font-bold text-mainPrimary">
                  SMS Preview
                </h3>
              </div>

              <span
                className={`
                  text-xs font-semibold
                  ${
                    isOverLimit
                      ? "text-negative"
                      : "text-neutralPrimary"
                  }
                `}
              >
                {smsLength}/{ASSEMBLY_SMS_LIMIT}
              </span>
            </div>

            <div
              className="
                min-h-17.5
                whitespace-pre-wrap
                wrap-break-word
                rounded-lg
                bg-neutralLight
                p-custom-16
                text-sm
                leading-relaxed
                text-mainPrimary
              "
            >
              {smsMessage}
            </div>

            {/* CHARACTER PROGRESS */}

            <div className="h-1.5 overflow-hidden rounded-full bg-neutralMed">
              <div
                className={`
                  h-full
                  rounded-full
                  transition-all
                  duration-200
                  ${
                    isOverLimit
                      ? "bg-negative"
                      : "bg-mainPrimary"
                  }
                `}
                style={{
                  width: `${Math.min(
                    (smsLength / ASSEMBLY_SMS_LIMIT) * 100,
                    100
                  )}%`,
                }}
              />
            </div>

            {isOverLimit && (
              <p className="text-xs text-negative">
                The SMS exceeds the allowed character limit.
              </p>
            )}
          </div>

          {/* ==================================
              FORM ERROR
          ================================== */}

          {formError && (
            <div className="rounded-lg bg-red-50 p-3">
              <p className="text-xs font-medium text-negative">
                {formError}
              </p>
            </div>
          )}

          {/* ==================================
              ACTION BUTTONS
          ================================== */}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isDeclaring}
              className="
                h-custom-16
                flex-1
                rounded-lg
                border
                border-neutralMed
                bg-white
                p-custom-16
                text-sm
                font-semibold
                text-neutralPrimary
                cursor-pointer
                transition-colors
                hover:bg-neutralLight
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleDeclareAssembly}
              className="
                flex
                h-custom-16
                flex-2
                items-center
                justify-center
                gap-2
                rounded-lg
                bg-mainPrimary
                p-custom-16
                text-sm
                font-bold
                text-white
                cursor-pointer
                transition-colors
                hover:bg-lightPrimary
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {isDeclaring ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                  Sending Announcement...
                </>
              ) : (
                <>
                  <Send size={16} />

                  Declare Assembly
                </>
              )}
            </button>
          </div>

        </div>
      </div>
    </MainModal>
  );
}