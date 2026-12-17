export type DevelopmentFundStatus = "unset" | "outstanding" | "partial" | "paid";

export function developmentFundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function developmentFundDue(amount: number | null | undefined) {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return null;
  return developmentFundMoney(amount);
}

export function developmentFundOutstanding(due: number | null, paid: number) {
  if (due == null) return null;
  return developmentFundMoney(Math.max(due - paid, 0));
}

export function developmentFundStatus(due: number | null, paid: number): DevelopmentFundStatus {
  if (due == null) return "unset";
  if (paid <= 0) return "outstanding";
  if (paid + 0.001 >= due) return "paid";
  return "partial";
}

export function developmentFundStatusLabel(status: DevelopmentFundStatus) {
  if (status === "paid") return "Paid";
  if (status === "partial") return "Partially Paid";
  if (status === "outstanding") return "Outstanding";
  return "No amount";
}
