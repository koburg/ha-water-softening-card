const { test } = require("node:test");
const assert = require("node:assert/strict");
const { nextVersion } = require("../scripts/next-version.cjs");

const release = (tag_name, extra = {}) => ({ tag_name, target_commitish: "old", ...extra });

test("starts at 1.0.0 and advances the highest published version", () => {
  assert.equal(nextVersion([[]], "new"), "1.0.0");
  assert.equal(nextVersion([[release("1.0.0")]], "new"), "1.1.0");
  assert.equal(nextVersion([[release("1.2.0")], [release("1.8.0"), release("1.9.0")]], "new"), "2.0.0");
  assert.equal(nextVersion([[release("9.9.0"), release("10.0.0")]], "new"), "10.1.0");
});

test("ignores unpublished releases and does not republish a commit", () => {
  assert.equal(nextVersion([[release("9.9.0", { draft: true }), release("2.0.0", { prerelease: true })]], "new"), "1.0.0");
  assert.equal(nextVersion([[release("1.0.0", { target_commitish: "current" })]], "current"), null);
});

test("rejects unexpected release versions and input", () => {
  assert.throws(() => nextVersion([[release("1.10.0")]], "new"), /Unsupported/);
  assert.throws(() => nextVersion({}, "new"), /Expected/);
});
