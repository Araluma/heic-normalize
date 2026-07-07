// Detection is the pure, Node-testable part of the library (decode needs a
// browser). Each fixture is a minimal ISO-BMFF header: 4-byte box size,
// "ftyp", then the 4-char major brand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isHeicFile } from "../dist/index.js";

function ftypFile(brand, name = "photo.heic") {
  const bytes = new Uint8Array(16);
  bytes.set([0x00, 0x00, 0x00, 0x18], 0); // box size
  bytes.set([0x66, 0x74, 0x79, 0x70], 4); // "ftyp"
  bytes.set([...brand].map((c) => c.charCodeAt(0)), 8);
  return new File([bytes], name, { type: "application/octet-stream" });
}

test("HEIC brands sniff true regardless of name/MIME", async () => {
  for (const brand of ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]) {
    assert.equal(await isHeicFile(ftypFile(brand, "renamed.jpg")), true, brand);
  }
});

test("AVIF shares the ftyp box but is NOT HEIC", async () => {
  assert.equal(await isHeicFile(ftypFile("avif")), false);
  assert.equal(await isHeicFile(ftypFile("avis")), false);
});

test("JPEG/PNG/empty sniff false even named .heic", async () => {
  const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])], "a.heic");
  const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])], "b.heic");
  const empty = new File([], "c.heic", { type: "image/heic" });
  assert.equal(await isHeicFile(jpeg), false);
  assert.equal(await isHeicFile(png), false);
  assert.equal(await isHeicFile(empty), false);
});

test("normalizeHeicFile passes non-HEIC through unchanged (same object)", async () => {
  const { normalizeHeicFile } = await import("../dist/index.js");
  const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])], "a.jpg", { type: "image/jpeg" });
  assert.equal(await normalizeHeicFile(jpeg), jpeg);
});
