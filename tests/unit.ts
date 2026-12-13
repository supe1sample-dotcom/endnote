import test from "node:test";
import assert from "node:assert/strict";
import {
  event,
  left,
  date,
  receipt,
  clean,
  validate,
  keys,
} from "../src/model.ts";
test("IST start", () => {
  assert.equal(new Date(event.start).toISOString(), "2026-12-21T05:30:00.000Z");
  assert.match(date(event.start), /11:00 AM IST/);
});
test("clock", () => {
  assert.deepEqual(left(Date.parse(event.start) - 90061000), [1, 1, 1, 1]);
  assert.deepEqual(left(Infinity), [0, 0, 0, 0]);
});
test("solo clears team", () => {
  const x = clean({
    participantName: " A ",
    classSection: "12b",
    participation: "Solo",
    contact: "+91 9000000000",
    teamName: "Team",
    activity: "Dance",
  });
  assert.equal(x.teamName, "");
  assert.ok(keys.every((k) => !validate(k, x)));
});
test("group and other", () => {
  const v = clean({ participation: "Group", activity: "Other act" });
  for (const k of keys)
    if (k !== "notes" && k !== "participation" && k !== "activity")
      assert.ok(validate(k, v));
});
test("receipt and duplicate", () => {
  assert.equal(receipt("ENDNOTE-1099"), "ENDNOTE-1099");
  assert.throws(() => receipt(null));
  assert.throws(() => receipt(null, "23505"), /already/);
});
