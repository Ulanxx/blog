# Blog 内容维护

- 原创文章放入 content/blog，沿用现有 MDX 字段和北京时间日期。检查标题、输入、预期输出以及来源。只使用公开信息，公开前去除私人路径、真实用户数据和密钥。不要把未公开代码或提交记录发送到外部服务。
- 日报使用「AI 每日精选」标签。归档时第一标签用「历史归档」，在正文首段附日期和新入口，保留原日期及 slug。入门迁移页用「入门文档」标签。「关于」收录站点说明。
- 公开文档由 content/guides 和原存储的章节组合。以线上 /api/library 和 /api/chapters/{chapterId} 为核对依据。按每本书和章节位置维护，更新验收练习、版本、核对日期和必要的正文修订。只修改 docs/tutorial 下的 Markdown 不会更改线上内容。禁止对生产库重跑 seed。保留原 ID 和阅读进度。不能把模拟接口测试写成真实模型测试。
- 部署前运行 node scripts/test-handbook.mjs、npm test、npm run typecheck 和 npm run build。避免让构建和类型检查同时写入 .next。检查 git diff --cached，排除不相关文件。推送后核对本次提交对应的部署、首页、文章或文档详情、搜索和 RSS。部署与其他 CI 状态分开报告。
