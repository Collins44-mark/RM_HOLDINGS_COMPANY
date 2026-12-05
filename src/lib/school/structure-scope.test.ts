import assert from "node:assert/strict";
import test from "node:test";
import { academicAccessMode, managesSchoolStructure } from "./structure-scope";

test("no level or class grant does not open the whole school", () => {
  assert.equal(academicAccessMode([]), "none");
});

test("a whole-school grant is the only way to see every class", () => {
  assert.equal(academicAccessMode([{ scope_kind: "school" }]), "school");
});

test("ticked levels and classes are the only ones kept", () => {
  assert.equal(academicAccessMode([{ scope_kind: "level" }]), "assigned");
  assert.equal(academicAccessMode([{ scope_kind: "class" }]), "assigned");
});

test("classes manage opens every level, including one the manager adds", () => {
  const manager = {
    role: "SCHOOL_MANAGER",
    modules: ["school"],
    permissions: ["school.classes.view", "school.classes.manage"],
  };
  assert.equal(managesSchoolStructure(manager), true);
});

test("class view without manage stays limited to ticked classes", () => {
  const teacher = {
    role: "TEACHER",
    modules: ["school"],
    permissions: ["school.classes.view", "school.students.view"],
  };
  assert.equal(managesSchoolStructure(teacher), false);
});
