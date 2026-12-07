import { Decimal } from "@prisma/client/runtime/library";

export const decimalToNumber = (
  value: Decimal | null | undefined
): number => {
  return value?.toNumber() ?? 0;
};

export const createDateRange = (
  startPeriod?: string,
  endPeriod?: string
) => {
  if (!startPeriod || !endPeriod) {
    return undefined;
  }

  const startDate = new Date(`${startPeriod}T00:00:00.000Z`);
  const exclusiveEndDate = new Date(
    `${endPeriod}T00:00:00.000Z`
  );

  exclusiveEndDate.setUTCDate(
    exclusiveEndDate.getUTCDate() + 1
  );

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(exclusiveEndDate.getTime())
  ) {
    throw new Error("Invalid report date range.");
  }

  if (startDate >= exclusiveEndDate) {
    throw new Error(
      "Start period cannot be later than end period."
    );
  }

  return {
    gte: startDate,
    lt: exclusiveEndDate,
  };
};


export const getAgentManagementMonthlyRange = (
  selectedMonth?: number,
  selectedYear?: number
) => {

  const PH_OFFSET = 8 * 60 * 60 * 1000;

  const philippineNow = new Date(
    Date.now() + PH_OFFSET
  );

  const month =
    selectedMonth ??
    philippineNow.getUTCMonth() + 1;

  const year =
    selectedYear ??
    philippineNow.getUTCFullYear();

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new Error("Invalid month.");
  }

  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100
  ) {
    throw new Error("Invalid year.");
  }

  const start = new Date(
    Date.UTC(year, month - 1, 1) -
      PH_OFFSET
  );

  const endExclusive = new Date(
    Date.UTC(year, month, 1) -
      PH_OFFSET
  );

  return {
    month,
    year,
    start,
    endExclusive,
  };
};