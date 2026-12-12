import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_NSSF_EMPLOYEE_PERCENT,
  DEFAULT_WCF_PERCENT,
  contributionMonths,
  statutoryContributions,
} from "./statutory-contributions";
test("a selected period counts each month the employee was employed", () => {
  assert.equal(contributionMonths("2026-10-01", "2026-10-31"), 1);
  assert.equal(contributionMonths("2026-01-01", "2026-12-12"), 12);
  assert.equal(contributionMonths("2026-01-01", "2026-12-31", "2026-11-04"), 2);
  assert.equal(contributionMonths("2026-01-01", "2026-03-31", "2026-05-01"), 0);
});

test("NSSF 10% and WCF 0.5% of 250,000", () => {
  const result = statutoryContributions({
    monthlySalary: 250_000,
    nssfEnabled: true,
    nssfEmployeePercent: DEFAULT_NSSF_EMPLOYEE_PERCENT,
    wcfEnabled: true,
    wcfPercent: DEFAULT_WCF_PERCENT,
  });
  assert.equal(result.nssfAmount, 25_000);
  assert.equal(result.wcfAmount, 1_250);
  assert.equal(result.employeeTakeHome, 223_750);
});

test("NSSF 10% and WCF 0.5% of 500,000", () => {
  const result = statutoryContributions({
    monthlySalary: 500_000,
    nssfEnabled: true,
    nssfEmployeePercent: 10,
    wcfEnabled: true,
    wcfPercent: 0.5,
  });
  assert.equal(result.nssfAmount, 50_000);
  assert.equal(result.wcfAmount, 2_500);
  assert.equal(result.employeeTakeHome, 447_500);
});

test("take-home deducts NSSF and WCF only when each one applies", () => {
  const both = statutoryContributions({
    monthlySalary: 250_000,
    fixedAllowances: 20_000,
    nssfEnabled: true,
    nssfEmployeePercent: 10,
    wcfEnabled: true,
    wcfPercent: 0.5,
  });
  assert.equal(both.wcfAmount, 1_350);
  assert.equal(both.employeeTakeHome, 223_650);

  const nssfOnly = statutoryContributions({
    monthlySalary: 250_000,
    nssfEnabled: true,
    nssfEmployeePercent: 10,
    wcfEnabled: false,
    wcfPercent: 0.5,
  });
  assert.equal(nssfOnly.employeeTakeHome, 225_000);

  const wcfOnly = statutoryContributions({
    monthlySalary: 250_000,
    nssfEnabled: false,
    nssfEmployeePercent: 10,
    wcfEnabled: true,
    wcfPercent: 0.5,
  });
  assert.equal(wcfOnly.employeeTakeHome, 248_750);
});

test("disabled contributions are not calculated", () => {
  const result = statutoryContributions({
    monthlySalary: 250_000,
    nssfEnabled: false,
    nssfEmployeePercent: 10,
    wcfEnabled: false,
    wcfPercent: 0.5,
  });
  assert.equal(result.nssfAmount, null);
  assert.equal(result.wcfAmount, null);
  assert.equal(result.employeeTakeHome, 250_000);
});
