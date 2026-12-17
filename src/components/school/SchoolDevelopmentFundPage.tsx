"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import {
  loadDevelopmentFundAction,
  recordDevelopmentFundPaymentAction,
  saveDevelopmentFundRatesAction,
  type DevelopmentFundRate,
  type DevelopmentFundStudent,
  type DevelopmentFundWorkspace,
} from "@/actions/school/development-fund";
import { CompactActionsMenu } from "@/components/supermarket/CompactActionsMenu";
import { SchoolIconWell, SchoolWorkflowButton } from "@/components/school/school-ui";
import { SchoolPagination } from "@/components/school/SchoolPagination";
import { ContainedDrawer, DrawerCancel } from "@/components/ui/ContainedDrawer";
import { glassPanel, inputClass, primaryButton, StatusPill, tableHead, tableScrollClass } from "@/components/supermarket/purchasing-ui";
import { cn } from "@/lib/cn";
import { formatAmount, formatTzs } from "@/lib/format/currency";
import { developmentFundStatusLabel } from "@/lib/school/development-fund";
import type { SchoolPageMeta } from "@/lib/school/pagination";
import { schoolPageMeta } from "@/lib/school/pagination";
import { formatCompactStudentNumber } from "@/lib/school/student-number";

type Year = { id: string; name: string; isCurrent: boolean };
type Level = { id: string; name: string };
type Summary = { expected: number; collected: number; outstanding: number; studentsDue: number };

const EMPTY_SUMMARY: Summary = { expected: 0, collected: 0, outstanding: 0, studentsDue: 0 };

function todayIso() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function SchoolDevelopmentFundPage({
  initial,
  pending = false,
}: {
  initial: DevelopmentFundWorkspace | null;
  pending?: boolean;
}) {
  const ready = Boolean(initial?.ok);
  const [error, setError] = useState<string | null>(ready || pending ? null : initial?.error ?? null);
  const [years] = useState<Year[]>(ready && initial?.ok ? initial.years : []);
  const [levels] = useState<Level[]>(ready && initial?.ok ? initial.levels : []);
  const [yearId, setYearId] = useState(ready && initial?.ok ? initial.academicYearId : "");
  const [levelId, setLevelId] = useState("");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [rates, setRates] = useState<DevelopmentFundRate[]>(ready && initial?.ok ? initial.rates : []);
  const [students, setStudents] = useState<DevelopmentFundStudent[]>(ready && initial?.ok ? initial.students : []);
  const [page, setPage] = useState<SchoolPageMeta>(ready && initial?.ok ? initial.page : schoolPageMeta(1, 0));
  const [summary, setSummary] = useState<Summary>(ready && initial?.ok ? initial.summary : EMPTY_SUMMARY);
  const [canManage, setCanManage] = useState(ready && initial?.ok ? initial.capabilities.canManage : false);
  const [canRecord, setCanRecord] = useState(ready && initial?.ok ? initial.capabilities.canRecord : false);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<DevelopmentFundStudent | null>(null);
  const [payment, setPayment] = useState({ amount: "", method: "CASH", paymentDate: todayIso(), reference: "" });
  const [addLevelId, setAddLevelId] = useState("");
  const [addAmount, setAddAmount] = useState("");

  function apply(result: DevelopmentFundWorkspace) {
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setYearId(result.academicYearId);
    setRates(result.rates);
    setStudents(result.students);
    setPage(result.page);
    setSummary(result.summary);
    setCanManage(result.capabilities.canManage);
    setCanRecord(result.capabilities.canRecord);
  }

  async function load(nextPage: number, next: { yearId?: string; levelId?: string; status?: string; q?: string } = {}) {
    const result = await loadDevelopmentFundAction({
      academicYearId: next.yearId ?? yearId,
      levelId: next.levelId ?? levelId,
      status: next.status ?? status,
      q: next.q ?? q,
      page: nextPage,
    });
    apply(result);
  }

  function rateValue(level: string) {
    return rates.find((row) => row.levelId === level)?.amount ?? 0;
  }

  async function addLevelAmount() {
    const amount = Number(addAmount.replace(/,/g, ""));
    if (!addLevelId) {
      setError("Choose a level.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter the development fund amount.");
      return;
    }
    setBusy(true);
    setError(null);
    const saved = await saveDevelopmentFundRatesAction({
      academicYearId: yearId,
      rates: [{ levelId: addLevelId, amount: addAmount }],
    });
    setBusy(false);
    if (!saved.ok) {
      setError(saved.error);
      return;
    }
    setRates((current) => [...current.filter((row) => row.levelId !== addLevelId), { levelId: addLevelId, amount }]);
    setLevelId(addLevelId);
    setStatus("all");
    setAddAmount("");
    await load(1, { levelId: addLevelId, status: "all" });
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 pb-10">
      <header>
        <h1 className="text-[26px] font-semibold tracking-[-0.045em] text-navy">Development Fund</h1>
        <p className="mt-1 text-[13.5px] text-slate-500">Add the amount for a level. Students in that level show it straight away.</p>
      </header>
      {error ? <p className="text-[13px] text-[#c45b66]">{error}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Expected", summary.expected, "Level amounts for listed students"],
          ["Collected", summary.collected, "Development fund received"],
          ["Outstanding", summary.outstanding, "Still to collect"],
          ["Students owing", summary.studentsDue, "Outstanding or partial"],
        ].map(([label, value, hint]) => (
          <section key={String(label)} className={cn(glassPanel, "px-4 py-3")}>
            <p className="text-[12px] font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-[18px] font-semibold tracking-[-0.03em] text-navy">
              {label === "Students owing" ? value : formatTzs(Number(value))}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>
          </section>
        ))}
      </div>

      <section className={glassPanel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-navy">Add level amount</h2>
            <p className="mt-1 text-[13px] text-slate-500">Students in the level are charged this amount.</p>
          </div>
          <select
            className={cn(inputClass, "!h-9 !w-auto !max-w-none !rounded-full min-w-[148px] shrink-0")}
            value={yearId}
            onChange={(event) => {
              setYearId(event.target.value);
              void load(1, { yearId: event.target.value });
            }}
          >
            <option value="">Academic Year</option>
            {years.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </div>
        {levels.length === 0 ? (
          <p className="mt-4 text-[13.5px] text-slate-500">{pending ? "Loading levels." : "No active levels yet."}</p>
        ) : canManage || canRecord ? (
          <form
            className="mt-4 flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void addLevelAmount();
            }}
          >
            <label className="text-[12px] font-medium text-slate-500">
              Level
              <select
                className={cn(inputClass, "!h-9 mt-1 min-w-[160px]")}
                value={addLevelId}
                onChange={(event) => {
                  const next = event.target.value;
                  setAddLevelId(next);
                  const existing = rateValue(next);
                  setAddAmount(existing ? String(existing) : "");
                }}
              >
                <option value="">Select level</option>
                {levels.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[12px] font-medium text-slate-500">
              Amount
              <input
                className={cn(inputClass, "!h-9 mt-1 w-[160px]")}
                inputMode="decimal"
                placeholder="Amount"
                value={addAmount}
                onChange={(event) => setAddAmount(event.target.value)}
              />
            </label>
            <SchoolWorkflowButton className={primaryButton} busy={busy} idleLabel="Add" busyLabel="Adding" onClick={() => void addLevelAmount()} />
          </form>
        ) : null}
        {rates.some((row) => row.amount > 0) ? (
          <div className={cn(tableScrollClass, "mt-4")}>
            <table className="w-full min-w-[420px] text-left">
              <thead>
                <tr className={tableHead}>
                  <th className="px-3 py-3 font-semibold">Level</th>
                  <th className="px-3 py-3 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {levels
                  .filter((level) => rateValue(level.id) > 0)
                  .map((level) => (
                    <tr key={level.id} className="border-t border-navy/5 text-[13.5px] text-navy">
                      <td className="px-3 py-3 font-semibold">{level.name}</td>
                      <td className="px-3 py-3 tabular-nums">{formatAmount(rateValue(level.id))}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <select
          className={cn(inputClass, "!h-9 !w-auto !max-w-none !rounded-full min-w-[148px] shrink-0")}
          value={levelId}
          onChange={(event) => {
            setLevelId(event.target.value);
            void load(1, { levelId: event.target.value });
          }}
        >
          <option value="">All Levels</option>
          {levels.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>
        <select
          className={cn(inputClass, "!h-9 !w-auto !max-w-none !rounded-full min-w-[156px] shrink-0")}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            void load(1, { status: event.target.value });
          }}
        >
          <option value="all">All Status</option>
          <option value="outstanding">Outstanding</option>
          <option value="partial">Partially Paid</option>
          <option value="paid">Paid</option>
          <option value="unset">No amount</option>
        </select>
        <form
          className="min-w-[220px] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            void load(1);
          }}
        >
          <input
            className={cn(inputClass, "!h-9 !rounded-full")}
            value={q}
            placeholder="Search student name / student no. / admission no."
            onChange={(event) => {
              const next = event.target.value;
              setQ(next);
              if (!next.trim()) void load(1, { q: "" });
            }}
          />
        </form>
      </div>

      {students.length === 0 ? (
        <section className={cn(glassPanel, "flex flex-col items-start gap-3 py-10")}>
          <SchoolIconWell icon={Wallet} />
          <h2 className="text-[18px] font-semibold tracking-[-0.04em] text-navy">
            {pending ? "Development Fund" : "No students for this filter."}
          </h2>
          <p className="text-[13.5px] text-slate-500">
            {pending ? "Loading student development fund accounts." : "Active enrollments in the selected year appear here."}
          </p>
        </section>
      ) : (
        <section className={glassPanel}>
          <div className={tableScrollClass}>
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className={tableHead}>
                  {["Student", "No.", "Level", "Class", "Due", "Paid", "Outstanding", "Status", ""].map((heading) => (
                    <th key={heading || "actions"} className="px-3 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((row) => (
                  <tr key={row.enrollmentId} className="border-t border-navy/5 text-[13.5px] text-navy">
                    <td className="px-3 py-3 font-semibold">{row.studentName}</td>
                    <td className="px-3 py-3 tabular-nums">{formatCompactStudentNumber(row.studentNumber)}</td>
                    <td className="px-3 py-3">{row.levelName}</td>
                    <td className="px-3 py-3">{row.className || "—"}</td>
                    <td className="px-3 py-3 tabular-nums">{row.dueAmount == null ? "—" : formatAmount(row.dueAmount)}</td>
                    <td className="px-3 py-3 tabular-nums">{formatAmount(row.paidAmount)}</td>
                    <td className="px-3 py-3 tabular-nums font-medium">
                      {row.outstandingAmount == null ? "—" : formatAmount(row.outstandingAmount)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill value={developmentFundStatusLabel(row.status)} />
                    </td>
                    <td className="px-3 py-3">
                      {canRecord && row.status !== "unset" && row.status !== "paid" ? (
                        <CompactActionsMenu
                          ariaLabel={`${row.studentName} development fund actions`}
                          items={[
                            {
                              label: "Record payment",
                              onSelect: () => {
                                setPaying(row);
                                setPayment({
                                  amount: row.outstandingAmount ? String(row.outstandingAmount) : "",
                                  method: "CASH",
                                  paymentDate: todayIso(),
                                  reference: "",
                                });
                              },
                            },
                          ]}
                        />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SchoolPagination page={page.page} total={page.total} onPage={(next) => void load(next)} />
        </section>
      )}

      {paying ? (
        <ContainedDrawer
          title="Record development fund"
          subtitle={`${paying.studentName} · ${paying.levelName}`}
          busy={busy}
          onClose={() => {
            if (!busy) setPaying(null);
          }}
          footer={
            <div className="flex justify-end gap-2">
              <DrawerCancel disabled={busy} />
              <SchoolWorkflowButton
                className={primaryButton}
                busy={busy}
                idleLabel="Record payment"
                busyLabel="Recording"
                onClick={async () => {
                  if (!paying) return;
                  setBusy(true);
                  setError(null);
                  const saved = await recordDevelopmentFundPaymentAction({
                    requestId: crypto.randomUUID(),
                    enrollmentId: paying.enrollmentId,
                    amount: payment.amount,
                    method: payment.method,
                    paymentDate: payment.paymentDate,
                    reference: payment.reference,
                  });
                  setBusy(false);
                  if (!saved.ok) {
                    setError(saved.error);
                    return;
                  }
                  setPaying(null);
                  await load(page.page);
                }}
              />
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-3">
            <label className="block text-[13px] text-slate-500">
              Amount
              <input
                className={cn(inputClass, "mt-1")}
                value={payment.amount}
                inputMode="decimal"
                onChange={(event) => setPayment({ ...payment, amount: event.target.value })}
              />
            </label>
            <label className="block text-[13px] text-slate-500">
              Date
              <input
                type="date"
                className={cn(inputClass, "mt-1")}
                value={payment.paymentDate}
                onChange={(event) => setPayment({ ...payment, paymentDate: event.target.value })}
              />
            </label>
            <label className="block text-[13px] text-slate-500">
              Method
              <select
                className={cn(inputClass, "mt-1")}
                value={payment.method}
                onChange={(event) => setPayment({ ...payment, method: event.target.value })}
              >
                <option value="CASH">Cash</option>
                <option value="MOBILE_MONEY">Mobile Money</option>
                <option value="BANK">Bank</option>
              </select>
            </label>
            <label className="block text-[13px] text-slate-500">
              Reference
              <input
                className={cn(inputClass, "mt-1")}
                value={payment.reference}
                onChange={(event) => setPayment({ ...payment, reference: event.target.value })}
              />
            </label>
          </div>
        </ContainedDrawer>
      ) : null}
    </div>
  );
}
