import assert from "node:assert/strict";
import test from "node:test";
import {
  developmentFundOutstanding,
  developmentFundStatus,
} from "./development-fund";

test("development fund follows the level amount", () => {
  assert.equal(developmentFundOutstanding(50000, 0), 50000);
  assert.equal(developmentFundStatus(50000, 0), "outstanding");
  assert.equal(developmentFundOutstanding(50000, 20000), 30000);
  assert.equal(developmentFundStatus(50000, 20000), "partial");
  assert.equal(developmentFundOutstanding(50000, 50000), 0);
  assert.equal(developmentFundStatus(50000, 50000), "paid");
  assert.equal(developmentFundOutstanding(null, 0), null);
  assert.equal(developmentFundStatus(null, 0), "unset");
});
