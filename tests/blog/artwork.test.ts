import { describe, expect, it } from "vitest";
import { artworkUrl, parseDrawing, renderDrawing } from "@/modules/blog/artwork";

describe("内容配图", () => {
  it("使用与服务器生成任务相同的指纹，文本变动后更新", () => {
    const url = artworkUrl("/blog/sample", "选择哪个版本", "说明 测试");
    expect(url).toBe("/artwork/d9db61281d41f8b3b9b29ac9d73f5bb4bda8ec059a4a9b8c28e61119f8d579b9");
    expect(artworkUrl("/blog/sample", "选择哪个版本", "修订")).not.toBe(url);
  });

  it("只绘制受限颜色和路径，异常内容使用稳定的临时插画", () => {
    const paths = Array.from({ length: 6 }, (_, i) => [`#ff123${i}`, "M0 0L11 11Z"]);
    const art = JSON.stringify({ sky: ["#ffffff", "#000000"], paths });
    const key = "ab".repeat(32);
    expect(renderDrawing(key, parseDrawing(art))).toContain('fill="#ff1230"');
    const preview = renderDrawing(key, null);
    for (const raw of ["{", art.replace("#ffffff", "url(external)"), art.replace("M0 0", "<script>"), art.repeat(1000)]) {
      expect(renderDrawing(key, parseDrawing(raw))).toBe(preview);
    }
    expect(renderDrawing("cd".repeat(32), null)).not.toBe(preview);
  });
});
