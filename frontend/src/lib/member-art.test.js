import assert from "node:assert/strict";
import test from "node:test";
import { initials, memberArt } from "./member-art.js";

test("a member always gets the same artwork", () => {
  assert.deepEqual(memberArt("member-1"), memberArt("member-1"));
});

test("members get different patterns, and every color is used", () => {
  const art = Array.from({ length: 2000 }, (_, index) =>
    memberArt(`member-${index}`),
  );
  assert.equal(new Set(art.map(({ rings }) => rings[5].path)).size, 2000);
  for (const tone of ["forest", "moss", "honey", "sage"]) {
    const share = art.filter((item) => item.tone === tone).length / 2000;
    assert.ok(share > 0.2 && share < 0.3, `${tone}: ${share}`);
  }
  for (const { tone, avatar, washes, rings } of art) {
    assert.notEqual(avatar, tone);
    assert.equal(washes.length, 2);
    assert.doesNotMatch(rings.at(-1).path, /NaN|Infinity/);
  }
});

test("initials use the first and last names", () => {
  assert.equal(initials("Asha Kale"), "AK");
  assert.equal(initials("  asha  ravi kale "), "AK");
  assert.equal(initials("Asha"), "A");
  assert.equal(initials("पार्थ शास्त्री"), "पाशा");
  assert.equal(initials(""), "");
});
