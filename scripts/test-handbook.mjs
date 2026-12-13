import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "handbook-"));
const source = readFileSync("content/guides/start.ts", "utf8");
const run = (...args) => execFileSync(process.execPath, args, { cwd: dir, encoding: "utf8" });
try {
  run("-e", source.match(/node -e "(.+)"/)[1]);
  writeFileSync(join(dir, "run.mjs"), source.match(/~~~js\n([\s\S]*?)~~~/)[1]);
  assert.match(run("run.mjs"), /小林周三/);
  writeFileSync(join(dir, "mock.mjs"), `
    import assert from "node:assert/strict";
    globalThis.fetch = async (url, options) => {
      const req = JSON.parse(options.body);
      assert.equal(url, "http://127.0.0.1:11434/api/generate");
      assert.equal(options.method, "POST");
      assert.equal(req.stream, false);
      assert.equal(req.model, "test");
      assert.match(req.prompt, /小周/);
      return Response.json({response: "小周 复核文案 待定"});
    };
  `);
  const output = run("--import", "./mock.mjs", "run.mjs", "test");
  const file = output.match(/summary-\d+\.txt/)[0];
  assert.equal(readFileSync(join(dir, file), "utf8"), "小周 复核文案 待定");
  console.log("手册脚本通过预览、模拟请求和文件写入测试");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
