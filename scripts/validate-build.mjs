import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";

const sourcePath = "Flight Simulator 3D v2.8.sb3";
const htmlPath = "dist/index.html";
const infoPath = "dist/build-info.json";

assert.ok(fs.existsSync(sourcePath), "Original Scratch source is missing");
assert.ok(fs.existsSync(htmlPath), "Standalone HTML build is missing");
assert.ok(fs.existsSync(infoPath), "Build metadata is missing");

const source = fs.readFileSync(sourcePath);
const html = fs.readFileSync(htmlPath);
const info = JSON.parse(fs.readFileSync(infoPath, "utf8"));
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const sourceSha256 = crypto.createHash("sha256").update(source).digest("hex");

assert.ok(html.byteLength > 10_000, "Standalone HTML output is unexpectedly small");
assert.match(html.toString("utf8").slice(0, 2048), /<html[\\s>]/i, "Output does not look like a standalone HTML document");
assert.equal(info.source, sourcePath, "Build metadata points at an unexpected source file");
assert.equal(info.sourceSha256, sourceSha256, "Build was not generated from the current original SB3");
assert.equal(info.packager, packageJson.devDependencies["@turbowarp/packager"], "Packager version differs from the pinned dependency");
assert.equal(info.outputBytes, html.byteLength, "Build metadata output size is incorrect");
assert.equal(info.graphicsProfile?.stageWidth, 480, "Scratch stage width must remain unchanged");
assert.equal(info.graphicsProfile?.stageHeight, 360, "Scratch stage height must remain unchanged");
assert.equal(info.graphicsProfile?.framerate, 30, "Original project timing must remain 30 Hz");
assert.equal(info.graphicsProfile?.interpolation, true, "Visual interpolation must remain enabled");
assert.equal(info.graphicsProfile?.highQualityPen, true, "High-quality pen rendering must remain enabled");
assert.equal(info.graphicsProfile?.maxTextureDimension, 4096, "Unexpected texture dimension profile");

console.log("Build validation passed.");
console.log(JSON.stringify({
  sourceBytes: source.byteLength,
  sourceSha256,
  standaloneHtmlBytes: html.byteLength,
  packager: info.packager,
  graphicsProfile: info.graphicsProfile
}, null, 2));
