# 0019 公开文章的独立配图

已采纳。首页、博客、每日精选、文档目录和博客正文使用同一配图。无需改写文章、数据库或原链接。

## 生成和降级

系统以公开索引中 href、title、text 三个字段按换行拼接后的 UTF-8 SHA-256 作为插画标识。标题、摘要、标签或系列名改变会生成新标识。只改正文沿用原图。每日精选还会读取相应已发布 JSON 中的条目标题辅助构图。模型仅接收公开标题、摘要、标签或栏目、精选条目标题和绘画要求。

独立的 blog-artwork.timer 每十分钟检查一次公开索引。脚本沿用服务器写作 Relay 的文本接口和凭据，只请求尚无有效插画的条目。每轮最多四篇，文件锁防止并发扫描。每次模型调用会消耗 Relay 额度。生成失败冷却一小时后重试，其他条目继续。任务不依赖本机，不阻塞发布。绘图表示主题，不能作为文章中的技术证据。

模型只返回颜色和路径数据。脚本校验结构、颜色、长度、图层数量并识别相同几何图形，原子写入独立目录。GET /artwork/[key] 仅接受 64 位小写十六进制标识，在本地重新校验并用固定模板生成 SVG。拒绝原始 HTML、SVG、脚本及外链。返回独立的沙箱策略。图片读取不触发模型调用。正式图缓存一天，缺图或数据异常时按标识绘制山景临时图并缓存一分钟。响应头 X-Illustration 分别为 generated 和 preview。

## 部署和恢复

1. 沿用 ADR 0018 的环境与服务账号。创建 /var/lib/blog-editorial/covers，属主和组为 blog-editorial，目录权限 0755，纳入备份。生产应用只需要读权限。测试环境通过 BLOG_COVER_DIR 指向隔离目录。
2. 安装 scripts/editorial/blog-artwork.service 和 blog-artwork.timer。通过服务 drop-in 写入 WorkingDirectory，使用与原创任务相同的当前版本软链。验证单元，执行 systemctl daemon-reload 和 systemctl enable --now blog-artwork.timer。
3. 使用 systemctl start blog-artwork.service 补查。通过 journalctl -u blog-artwork.service、定时器状态和图片响应头核验。再次执行应跳过已有图。新增文档和重发稿均使用同一流程。
4. 回退时停止并禁用定时器，停止服务。保留插画目录即可回退站点版本。替换个别图时将对应 JSON 移到备份目录后补查，已有浏览器缓存至多保留一天。
