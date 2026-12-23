import test from "node:test";
import assert from "node:assert/strict";
import { landingRotation, normalizeRotation, polarPoint, sectorPath } from "./wheel.js";

test("each result lands under the fixed pointer after complete turns", () => {
  for (const count of [6, 7]) {
    for (const current of [-720, 0, 47, 359, 1085]) {
      for (let index = 0; index < count; index += 1) {
        const rotation = landingRotation(current, index, count);
        const segmentCenter = -90 + ((index + 0.5) * 360) / count;
        const point = polarPoint(187, segmentCenter + rotation);
        assert.ok(Math.abs(point.x - 220) < 0.000001);
        assert.ok(Math.abs(point.y - 33) < 0.000001);
        assert.ok(rotation >= current + 6 * 360);
      }
    }
  }
});

test("unknown prizes cannot silently land on the first segment", () => {
  assert.throws(() => landingRotation(0, -1, 6), RangeError);
  assert.throws(() => landingRotation(0, 6, 6), RangeError);
});

test("the complete wheel has finite closed sectors and bounded rotation", () => {
  for (let index = 0; index < 6; index += 1) {
    assert.match(sectorPath(index, 6), /^M220 220 L.+ A187 187 0 0 1 .+ Z$/);
    assert.doesNotMatch(sectorPath(index, 6), /NaN|Infinity/);
  }
  assert.equal(normalizeRotation(-30), 330);
  assert.equal(normalizeRotation(2190), 30);
});
