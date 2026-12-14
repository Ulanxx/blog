import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { expect, test } from "vitest";

test("审计区分路由和用户路径，缺少许可时只认可已核验的版本", () => {
  const cwd = mkdtempSync(resolve(tmpdir(), "blog-audit-"));
  try {
    execFileSync("git", ["init", "--quiet"], { cwd });
    writeFileSync(resolve(cwd, "package.json"), JSON.stringify({ version: "0.1.0", license: "Apache-2.0" }));
    const audit = (line: string, version: string) => {
      writeFileSync(resolve(cwd, "README.md"), line);
      writeFileSync(resolve(cwd, "package-lock.json"), JSON.stringify({
        packages: { "node_modules/khroma": { version } },
      }));
      // 这个小仓库不包含其余发布文档，只检查两份测试文件的审计结果。
      const result = spawnSync(process.execPath, [resolve("scripts/release-audit.mjs")], { cwd, encoding: "utf8" });
      expect(result.stderr).toContain("Release audit failed");
      return result.stderr;
    };
    const route = audit("POST /v1/users/:userId/tool", "2.1.0");
    expect(route).not.toContain("包含本机用户绝对路径");
    expect(route).not.toContain("khroma 缺少 license");
    const local = audit(["", "Users", "test", "project"].join("/"), "2.1.1");
    expect(local).toContain("README.md: 包含本机用户绝对路径");
    expect(local).toContain("khroma 缺少 license");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
