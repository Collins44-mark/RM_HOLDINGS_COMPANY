/** Employee NSSF rate. Deducted from the employee's monthly salary. */
export const DEFAULT_NSSF_EMPLOYEE_PERCENT = 10;

/** Employer WCF rate. Deducted from take-home salary when WCF applies. */
export const DEFAULT_WCF_PERCENT = 0.5;

export type StatutorySettings = {
  nssfEnabled: boolean;
  nssfEmployeePercent: number;
  wcfEnabled: boolean;
  wcfPercent: number;
};

export const DEFAULT_STATUTORY_SETTINGS: StatutorySettings = {
  nssfEnabled: true,
  nssfEmployeePercent: DEFAULT_NSSF_EMPLOYEE_PERCENT,
  wcfEnabled: true,
  wcfPercent: DEFAULT_WCF_PERCENT,
};

export function parseContributionPercent(value: unknown): number | null {
  if (value == null || String(value).trim() === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/,/g, "").replace(/%/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return Math.round(n * 1000) / 1000;
}

export function statutorySettingsFromRow(row: Record<string, unknown> | null | undefined): StatutorySettings {
  if (!row || !("nssf_enabled" in row || "nssf_employee_percent" in row || "wcf_enabled" in row || "wcf_percent" in row)) {
    return DEFAULT_STATUTORY_SETTINGS;
  }
  return {
    nssfEnabled: row.nssf_enabled == null ? true : Boolean(row.nssf_enabled),
    nssfEmployeePercent: parseContributionPercent(row.nssf_employee_percent) ?? DEFAULT_NSSF_EMPLOYEE_PERCENT,
    wcfEnabled: row.wcf_enabled == null ? true : Boolean(row.wcf_enabled),
    wcfPercent: parseContributionPercent(row.wcf_percent) ?? DEFAULT_WCF_PERCENT,
  };
}

export function contributionMonths(from: string, to: string, employmentDate?: string | null) {
  const start = parseIsoDate(from);
  const end = parseIsoDate(to);
  if (!start || !end || end < start) return 1;
  let fromDate = start;
  const hired = employmentDate ? parseIsoDate(employmentDate.slice(0, 10)) : null;
  if (hired && hired > end) return 0;
  if (hired && hired > fromDate) fromDate = hired;
  return (end.getFullYear() - fromDate.getFullYear()) * 12 + (end.getMonth() - fromDate.getMonth()) + 1;
}

function parseIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function money(value: number) {
  return Math.round(value * 100) / 100;
}

/**
 * NSSF uses the monthly salary. WCF uses that salary plus any fixed allowances
 * that form part of the regular wage. Take-home is the salary after each
 * contribution that applies.
 */
export function statutoryContributions(input: StatutorySettings & { monthlySalary: number | null; fixedAllowances?: number | null }) {
  const salary = input.monthlySalary;
  if (salary == null || !Number.isFinite(salary) || salary < 0) {
    return { nssfAmount: null as number | null, wcfAmount: null as number | null, wcfBase: null as number | null, employeeTakeHome: null as number | null };
  }
  const allowances = Math.max(0, input.fixedAllowances ?? 0);
  const wcfBase = money(salary + allowances);
  const nssfAmount = input.nssfEnabled ? money((salary * input.nssfEmployeePercent) / 100) : null;
  const wcfAmount = input.wcfEnabled ? money((wcfBase * input.wcfPercent) / 100) : null;
  const employeeTakeHome = money(salary - (nssfAmount ?? 0) - (wcfAmount ?? 0));
  return { nssfAmount, wcfAmount, wcfBase, employeeTakeHome };
}
