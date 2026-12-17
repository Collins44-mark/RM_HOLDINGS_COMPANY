"use server";

import { revalidatePath } from "next/cache";
import { writeAuditEvent } from "@/lib/audit";
import { requireAuth } from "@/lib/auth/session";
import { isOwnerRole } from "@/lib/auth/rbac";
import { matchPermission } from "@/lib/config/permissions";
import {
  isSchoolMissingRelation,
  mapSchoolDbError,
  requireAnySchoolPermission,
  schoolActionError,
  SchoolError,
} from "@/lib/school/access";
import {
  developmentFundDue,
  developmentFundMoney,
  developmentFundOutstanding,
  developmentFundStatus,
  type DevelopmentFundStatus,
} from "@/lib/school/development-fund";
import { schoolPageMeta, schoolPageRange } from "@/lib/school/pagination";

const VIEW = "school.fees.view";
const MANAGE = "school.fees.manage";
const RECORD = "school.fees.record";
const VERIFY = "school.fees.verify";
const RECEIPT = "school.fees.receipt";
const READ = [VIEW, MANAGE, RECORD, VERIFY, RECEIPT];

export type DevelopmentFundStudent = {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  studentNumber: string;
  admissionNumber: string;
  levelId: string;
  levelName: string;
  className: string;
  dueAmount: number | null;
  paidAmount: number;
  outstandingAmount: number | null;
  status: DevelopmentFundStatus;
};

export type DevelopmentFundRate = {
  levelId: string;
  amount: number;
};

function str(value: unknown) {
  return String(value ?? "").trim();
}

function num(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function hasPerm(user: Awaited<ReturnType<typeof requireAuth>>, permission: string) {
  if (isOwnerRole(user.roleCode)) return true;
  return user.permissions.some((matcher) => matcher !== "*" && matchPermission(permission, matcher));
}

function caps(user: Awaited<ReturnType<typeof requireAuth>>) {
  return {
    canManage: hasPerm(user, MANAGE),
    canRecord: hasPerm(user, RECORD),
  };
}

function methodValue(value: unknown): "CASH" | "MOBILE_MONEY" | "BANK" {
  const next = str(value).toUpperCase();
  if (next === "CASH" || next === "MOBILE_MONEY" || next === "BANK") return next;
  throw new SchoolError("Choose a valid payment method.", "VALIDATION");
}

function parseAmount(value: unknown) {
  const raw = str(value).replace(/,/g, "");
  if (!raw) return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999_999_999.99) {
    throw new SchoolError("Enter a valid amount.", "VALIDATION");
  }
  return developmentFundMoney(parsed);
}

function searchNeedle(value: unknown) {
  return str(value).toLowerCase();
}

export async function loadDevelopmentFundAction(input: {
  academicYearId?: string;
  levelId?: string;
  status?: string;
  q?: string;
  page?: number;
} = {}) {
  try {
    const user = await requireAuth();
    const { supabase, businessUnitId } = await requireAnySchoolPermission(READ);
    const [yearsRes, levelsRes] = await Promise.all([
      supabase
        .from("sch_academic_years")
        .select("id, name, is_current")
        .eq("business_unit_id", businessUnitId)
        .eq("is_active", true)
        .order("start_date", { ascending: false }),
      supabase
        .from("sch_class_levels")
        .select("id, name")
        .eq("business_unit_id", businessUnitId)
        .eq("is_active", true)
        .order("sort_order"),
    ]);
    if (yearsRes.error) mapSchoolDbError(yearsRes.error, "load");
    if (levelsRes.error) mapSchoolDbError(levelsRes.error, "load");
    const years = (yearsRes.data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      isCurrent: Boolean(row.is_current),
    }));
    const levels = (levelsRes.data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }));
    const academicYearId = str(input.academicYearId) || years.find((row) => row.isCurrent)?.id || years[0]?.id || "";
    const ratesRes = academicYearId
      ? await supabase
          .from("sch_development_fund_rates")
          .select("level_id, amount")
          .eq("business_unit_id", businessUnitId)
          .eq("academic_year_id", academicYearId)
      : { data: [], error: null };
    if (ratesRes.error) {
      if (isSchoolMissingRelation(ratesRes.error)) {
        throw new SchoolError("Development fund is not ready yet. Apply the latest database migration.", "NOT_CONFIGURED");
      }
      mapSchoolDbError(ratesRes.error, "load");
    }
    const rateByLevel = new Map((ratesRes.data ?? []).map((row) => [String(row.level_id), developmentFundDue(num(row.amount))]));
    const rates: DevelopmentFundRate[] = levels.map((level) => ({
      levelId: level.id,
      amount: rateByLevel.get(level.id) ?? 0,
    }));

    if (academicYearId) {
      const accounts = await supabase
        .from("sch_v_fee_accounts")
        .select("enrollment_id, student_id, student_number, student_name, admission_number, class_name, class_code, level_id, level_name, academic_year_id")
        .eq("business_unit_id", businessUnitId)
        .eq("academic_year_id", academicYearId)
        .limit(1000);
      if (accounts.error) mapSchoolDbError(accounts.error, "load");
      const payments = await supabase
        .from("sch_development_fund_payments")
        .select("enrollment_id, amount")
        .eq("business_unit_id", businessUnitId)
        .eq("academic_year_id", academicYearId);
      if (payments.error) {
        if (isSchoolMissingRelation(payments.error)) {
          throw new SchoolError("Development fund is not ready yet. Apply the latest database migration.", "NOT_CONFIGURED");
        }
        mapSchoolDbError(payments.error, "load");
      }
      const paidByEnrollment = new Map<string, number>();
      for (const row of payments.data ?? []) {
        const id = String(row.enrollment_id);
        paidByEnrollment.set(id, developmentFundMoney((paidByEnrollment.get(id) ?? 0) + num(row.amount)));
      }
      const levelId = str(input.levelId);
      const status = str(input.status) || "all";
      const q = searchNeedle(input.q);
      const mapped = (accounts.data ?? [])
        .map((row) => {
          const enrollmentId = String(row.enrollment_id);
          const rowLevelId = String(row.level_id);
          const dueAmount = rateByLevel.get(rowLevelId) ?? null;
          const paidAmount = paidByEnrollment.get(enrollmentId) ?? 0;
          return {
            enrollmentId,
            studentId: String(row.student_id),
            studentName: String(row.student_name ?? ""),
            studentNumber: String(row.student_number ?? ""),
            admissionNumber: String(row.admission_number ?? ""),
            levelId: rowLevelId,
            levelName: String(row.level_name ?? ""),
            className: String(row.class_code || row.class_name || ""),
            dueAmount,
            paidAmount,
            outstandingAmount: developmentFundOutstanding(dueAmount, paidAmount),
            status: developmentFundStatus(dueAmount, paidAmount),
          } satisfies DevelopmentFundStudent;
        })
        .filter((row) => !levelId || row.levelId === levelId)
        .sort((a, b) => a.levelName.localeCompare(b.levelName) || a.studentName.localeCompare(b.studentName));
      const expected = developmentFundMoney(mapped.reduce((sum, row) => sum + (row.dueAmount ?? 0), 0));
      const collected = developmentFundMoney(mapped.reduce((sum, row) => sum + row.paidAmount, 0));
      const outstanding = developmentFundMoney(mapped.reduce((sum, row) => sum + (row.outstandingAmount ?? 0), 0));
      const studentsDue = mapped.filter((row) => row.status === "outstanding" || row.status === "partial").length;
      const students = mapped.filter((row) => {
        if (status !== "all" && row.status !== status) return false;
        if (!q) return true;
        return [row.studentName, row.studentNumber, row.admissionNumber].some((value) => value.toLowerCase().includes(q));
      });
      const range = schoolPageRange(input.page ?? 1);
      return {
        ok: true as const,
        years,
        levels,
        academicYearId,
        rates,
        students: students.slice(range.from, range.to + 1),
        page: schoolPageMeta(range.page, students.length),
        summary: { expected, collected, outstanding, studentsDue },
        capabilities: caps(user),
      };
    }
    return {
      ok: true as const,
      years,
      levels,
      academicYearId,
      rates,
      students: [] as DevelopmentFundStudent[],
      page: schoolPageMeta(1, 0),
      summary: { expected: 0, collected: 0, outstanding: 0, studentsDue: 0 },
      capabilities: caps(user),
    };
  } catch (error) {
    return { ok: false as const, error: schoolActionError(error) };
  }
}

export type DevelopmentFundWorkspace = Awaited<ReturnType<typeof loadDevelopmentFundAction>>;

export async function saveDevelopmentFundRatesAction(input: {
  academicYearId: string;
  rates: Array<{ levelId: string; amount: string }>;
}) {
  try {
    const { supabase, businessUnitId } = await requireAnySchoolPermission([MANAGE, RECORD]);
    const academicYearId = str(input.academicYearId);
    if (!academicYearId) throw new SchoolError("Choose an academic year.", "VALIDATION");
    const levels = await supabase
      .from("sch_class_levels")
      .select("id")
      .eq("business_unit_id", businessUnitId)
      .eq("is_active", true);
    if (levels.error) mapSchoolDbError(levels.error, "load");
    const allowed = new Set((levels.data ?? []).map((row) => String(row.id)));
    const rows = input.rates
      .filter((row) => allowed.has(str(row.levelId)))
      .map((row) => ({
        business_unit_id: businessUnitId,
        academic_year_id: academicYearId,
        level_id: str(row.levelId),
        amount: parseAmount(row.amount),
      }));
    if (!rows.length) throw new SchoolError("Add a level before setting the development fund.", "VALIDATION");
    const saved = await supabase.from("sch_development_fund_rates").upsert(rows, {
      onConflict: "business_unit_id,academic_year_id,level_id",
    });
    if (saved.error) {
      if (isSchoolMissingRelation(saved.error)) {
        throw new SchoolError("Development fund is not ready yet. Apply the latest database migration.", "NOT_CONFIGURED");
      }
      mapSchoolDbError(saved.error);
    }
    await writeAuditEvent({
      action: "school.development_fund_rates_saved",
      module: "school",
      description: "Development fund amounts saved by level",
      severity: "medium",
      entityType: "sch_development_fund_rates",
      entityId: academicYearId,
      businessUnitId,
    });
    revalidatePath("/school/development-fund");
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: schoolActionError(error) };
  }
}

export async function recordDevelopmentFundPaymentAction(input: {
  requestId: string;
  enrollmentId: string;
  amount: string;
  method: string;
  paymentDate: string;
  reference?: string;
  notes?: string;
}) {
  try {
    const { supabase, businessUnitId, userId } = await requireAnySchoolPermission([RECORD]);
    const enrollmentId = str(input.enrollmentId);
    const requestId = str(input.requestId);
    const paymentDate = str(input.paymentDate);
    if (!enrollmentId) throw new SchoolError("Choose a student.", "VALIDATION");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) throw new SchoolError("Choose a payment date.", "VALIDATION");
    const amount = parseAmount(input.amount);
    if (amount <= 0) throw new SchoolError("Enter the amount paid.", "VALIDATION");
    const account = await supabase
      .from("sch_v_fee_accounts")
      .select("enrollment_id, student_id, academic_year_id, level_id, student_name")
      .eq("business_unit_id", businessUnitId)
      .eq("enrollment_id", enrollmentId)
      .maybeSingle();
    if (account.error) mapSchoolDbError(account.error, "load");
    if (!account.data) throw new SchoolError("Student enrollment was not found.", "NOT_FOUND");
    const academicYearId = String(account.data.academic_year_id);
    const levelId = String(account.data.level_id);
    const rate = await supabase
      .from("sch_development_fund_rates")
      .select("amount")
      .eq("business_unit_id", businessUnitId)
      .eq("academic_year_id", academicYearId)
      .eq("level_id", levelId)
      .maybeSingle();
    if (rate.error) {
      if (isSchoolMissingRelation(rate.error)) {
        throw new SchoolError("Development fund is not ready yet. Apply the latest database migration.", "NOT_CONFIGURED");
      }
      mapSchoolDbError(rate.error, "load");
    }
    const due = developmentFundDue(num(rate.data?.amount));
    if (due == null) throw new SchoolError("Set the development fund amount for this level first.", "VALIDATION");
    const paid = await supabase
      .from("sch_development_fund_payments")
      .select("amount")
      .eq("business_unit_id", businessUnitId)
      .eq("academic_year_id", academicYearId)
      .eq("enrollment_id", enrollmentId);
    if (paid.error) mapSchoolDbError(paid.error, "load");
    const paidAmount = developmentFundMoney((paid.data ?? []).reduce((sum, row) => sum + num(row.amount), 0));
    const outstanding = developmentFundOutstanding(due, paidAmount) ?? 0;
    if (amount > outstanding + 0.001) {
      throw new SchoolError("This payment is more than the outstanding development fund.", "VALIDATION");
    }
    const inserted = await supabase.from("sch_development_fund_payments").insert({
      business_unit_id: businessUnitId,
      academic_year_id: academicYearId,
      level_id: levelId,
      enrollment_id: enrollmentId,
      student_id: String(account.data.student_id),
      amount,
      method: methodValue(input.method),
      payment_date: paymentDate,
      reference: str(input.reference).slice(0, 80),
      notes: str(input.notes).slice(0, 240),
      request_id: requestId,
      recorded_by: userId,
    });
    if (inserted.error) {
      if (inserted.error.code === "23505") return { ok: true as const };
      if (isSchoolMissingRelation(inserted.error)) {
        throw new SchoolError("Development fund is not ready yet. Apply the latest database migration.", "NOT_CONFIGURED");
      }
      mapSchoolDbError(inserted.error);
    }
    await writeAuditEvent({
      action: "school.development_fund_payment_recorded",
      module: "school",
      description: `Development fund payment recorded · ${String(account.data.student_name ?? "")} · ${amount}`,
      severity: "medium",
      entityType: "sch_development_fund_payments",
      entityId: enrollmentId,
      businessUnitId,
    });
    revalidatePath("/school/development-fund");
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: schoolActionError(error) };
  }
}
