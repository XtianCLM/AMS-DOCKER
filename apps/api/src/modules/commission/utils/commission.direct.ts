// import { DirectCommissionParams } from "@repo/shared";

// export const calculateDirectCommission = ({
//   treshold,
//   formulaType,
//   installmentAmount,
//   term,
//   piraRate,
// }: DirectCommissionParams) => {

//   const computedAmount =
//     (
//       installmentAmount *
//       (piraRate / 100)
//     ) /
//     12 *
//     term;

//   switch (formulaType) {

//     case "FORMULA2":
//         return computedAmount;

//     case "FORMULA3":
//         return computedAmount;


//     case "FORMULA4":
//       return Math.max(
//         computedAmount, 
//         treshold
//     ) ;

//     default:
//       throw new Error(
//         "Unknown formula"
//       );
//   }
// };


import type {
  DirectCommissionParams,
} from "@repo/shared";

export const calculateDirectCommission = ({
  treshold,
  formulaType,
  installmentAmount,
  term,
  piraRate,
  additionalAmount = 0,
}: DirectCommissionParams) => {

  if (
    !Number.isFinite(installmentAmount) ||
    installmentAmount < 0
  ) {
    throw new Error("Invalid loan amount");
  }

  if (!Number.isInteger(term) || term <= 0) {
    throw new Error("Invalid loan term");
  }

  const computedAmount =
    (
      installmentAmount *
      (piraRate / 100)
    ) /
    12 *
    term;

  let commissionAmount: number;

  switch (formulaType) {

    case "FORMULA2":
    case "FORMULA3":
      commissionAmount = computedAmount;
      break;

    case "FORMULA4":
      commissionAmount =
        Math.max(
          computedAmount,
          treshold
        ) + additionalAmount;

      break;

    default:
      throw new Error(
        "Unknown commission formula"
      );
  }

  return Number(
    commissionAmount.toFixed(2)
  );
};