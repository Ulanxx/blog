# ZMZAI Blog 数据备份与恢复

```mermaid
---
config:
  look: handDrawn
---
flowchart LR
    A["暂停定时器、服务与投递"] --> B["同一恢复点<br/>精选、live、private、covers"]
    B --> C["全新隔离目录<br/>核对清单、权限和版本"]
    D["发布包、媒体、数据库<br/>隔离配置"] --> C
    C --> E["公开内容<br/>正文、书签、索引、配图、RSS"]
    C --> F["私有记录<br/>报告与验收标记配对"]
    E --> G{"两侧均已核实？"}
    F --> G
    G -->|是| H["记录结果<br/>演练结束，任务保持关闭"]
    G -->|否| I["保留原快照<br/>隔离异常，重新核对"]
```

发布包之外还有四个持久目录。**应用回滚不会还原这些文件，管理员 JSON 导出也不能替代文件、数据库和媒体备份。** 公开文章免登录，报告只供编辑任务读取。文章可访问和任务已验收须分别取证。

## 1. 建议恢复目标

下表为建议值，实际恢复点和耗时须在演练中记录。

| 数据 | 建议 RPO | 建议 RTO | 主备份 |
| --- | --- | --- | --- |
| 每日精选、实时修订和私有验收记录 | 每次发布或验收后，最长 24 小时 | 4 小时以内 | 同一批次的加密文件快照 |
| 文章配图 | 24 小时以内 | 8 小时以内 | 同批保存配图 JSON，缺图时允许临时预览 |
| MongoDB 业务数据 | 24 小时以内 | 4 小时以内 | Atlas Cloud Backup / `mongodump` |
| OSS 或本地视频与资料 | 24 小时以内 | 8 小时以内 | 对象版本、跨区域复制或文件副本及清单 |
| 服务器与 Vercel 配置 | 每次变更 | 2 小时以内 | 受控密码库中的变量清单、服务单元与覆盖配置 |
| Git 源码、静态内容与配置 | 每次提交 | 1 小时以内 | Git 远端与对应 Release |

RPO 是最多可接受丢失的数据时间，RTO 是恢复服务所需时间。按实际写入量提高快照频率。RSS、书签索引和检索结果从源数据重新生成，缓存不作恢复依据。读者在浏览器本地的个人收藏不在服务器备份中。

## 2. 服务器文件清单与一致性

| 恢复对象 | 默认位置及隔离配置 | 必须保留和核对的内容 |
| --- | --- | --- |
| [每日精选 · ADR 0015](decisions/0015-server-daily.md) | `/var/lib/blog-daily` → `BLOG_DAILY_DIR` | `ai-daily-YYYY-MM-DD.json` 的日期、标题和 3 至 5 条来源。历史同名 `content/blog/*.mdx` 优先，两个来源都要保留。 |
| [实时原创与修订 · ADR 0016](decisions/0016-editorial.md) | `/var/lib/blog-editorial/live` → `BLOG_EDITORIAL_DIR` | `YYYY-MM-DD-{original,docs,review}.json` 全部历史。保存原创、[可选新增指南](decisions/0017-scheduled-guides.md)和有序替换记录，保留原文章 slug、章节 ID 和修订前的基准正文。 |
| 私有报告与验收 | `/var/lib/blog-editorial/private`，固定在 `BLOG_EDITORIAL_DIR` 的父目录下，与 `live` 同级 | 同一日期和类型的 `.report`、`.done`、`.draft`、`.interrupted` 及锁文件。保留审稿依据和失败记录。锁文件存在不代表任务正在执行。 |
| [配图 · ADR 0019](decisions/0019-article-artwork.md) | `/var/lib/blog-editorial/covers` → `BLOG_COVER_DIR` | `<64 位小写十六进制 key>.json` 和重试标记 `.retry` 的时间。按公开索引的 `href`、`title`、`text` 用换行连接，取 UTF-8 字节的 SHA-256。只改正文沿用原图。 |
| 静态来源与双语 RSS | 对应版本的 `content/`、`public/`、专题元数据及路由代码 | 保留中英文 MDX 配对、案例和静态图片。用隔离的 `APP_URL` 重建 `/feed.xml`、`/en/feed.xml`，不复制旧域名下的 XML。 |

### 取快照与核对权限

- [ ] 核实实际挂载、配置覆盖、发布版本、时区和最近到期时段。暂停投递，停用 `blog-daily.timer`、`blog-editorial@{original,docs,review}.timer`、`blog-artwork.timer` 及对应服务，确认没有在途写入或等待重试。只停定时器可能留下正在运行的服务。
- [ ] 四个目录按同一恢复点取快照，尤其要将 `live` 和 `private` 成对保存。记录快照编号、北京时间、发布版本、数据库与媒体恢复点、相对路径、文件数、大小、SHA-256、属主、组、权限及修改时间。清单和备份一起加密，存入 Blog 独立的受限存储，保留上一份已验证快照。备份、私有文件和密钥均不得进入 Git、静态目录或公开日志。
- [ ] 核对目录权限。每日精选由 `blog-daily` 写入，编辑目录由 `blog-editorial` 写入。`blog-daily`、`live`、`covers` 目录为 `0755`，公开 JSON 为 `0644`，站点只读。`private` 为 `0700`，草稿、报告和验收文件为 `0600`，站点账号不可读取。不要将整个编辑根目录映射到 Web 路径。
- [ ] 日常备份完成后，按原状态恢复源端任务。演练目标始终关闭定时器和外发。下方离线演练自行生成快照，无需操作源端。

### 按日期和任务类型对账

| 文件组合 | 恢复判断 |
| --- | --- |
| `live`、`.report`、`.done` 齐全 | 核对文件名、JSON 中的日期和类型、报告的来源与修订结果、`.done` 的 `verified` 时间，再独立检查公开效果。 |
| 已有 `live` 和报告，缺 `.done` | 标记待验收。保留原文，后续只复核，不能重发或手工补写成功标记。 |
| 报告读取超时或权限不足 | 标记报告无法确认。保留独立的文章访问结论，不能据此判定文件缺失。 |
| 已确认报告缺失、标记孤立、日期不符或只有报告没有正文 | 暂停该任务，核对原快照与 `.interrupted`，找回同批文件。孤立的 `.done` 会使任务跳过，不能单凭它认定恢复成功。 |
| 仅有草稿或文档周检没有 `additions` | 草稿保持私有。无新增稿时核对报告及实际修订，不凭空创建指南。 |

## 3. MongoDB Atlas

### 推荐配置

1. 为 Production 使用独立 Atlas Project、Cluster 与 Database User；
2. 开启 Cloud Backup 和 Point-in-Time Restore（套餐支持时）；
3. 保留至少 7 个每日恢复点、4 个每周恢复点；
4. 配置备份失败、存储增长和连接数告警；
5. Preview 与恢复演练数据库不能连接正式站域名。

Atlas 恢复时优先恢复到新 Cluster 或新数据库名，不直接覆盖 Production。确认用户、订单、PaymentEvent、Entitlement 与 MediaAsset 数量后，再切换 `MONGODB_URI` 并重新部署。

### 自托管 MongoDB

在受控终端安装与服务端版本兼容的 MongoDB Database Tools。以下示例在仓库外的受限目录中用 zsh 执行。不要把 URI 写入仓库、脚本或 Shell 历史。

```zsh
read -s "MONGODB_BACKUP_URI?MongoDB URI: "
mongodump \
  --uri "$MONGODB_BACKUP_URI" \
  --archive="mdldm-$(date +%Y%m%d-%H%M).archive" \
  --gzip
unset MONGODB_BACKUP_URI
```

归档文件应加密后传到独立存储，并记录 MongoDB 与 Database Tools 版本。恢复演练使用全新数据库：

```zsh
read -s "MONGODB_RESTORE_URI?Restore target URI: "
mongorestore \
  --uri "$MONGODB_RESTORE_URI" \
  --archive="replace-with-backup.archive" \
  --gzip \
  --nsFrom="mdldm_knowledge_kit.*" \
  --nsTo="mdldm_knowledge_kit_restore_drill.*"
unset MONGODB_RESTORE_URI
```

不要把示例中的目标数据库名替换成 Production，除非已经完成停机、二次确认和可回退快照。

## 4. 阿里云 OSS 与本地媒体

1. Bucket 保持私有并开启 Block Public Access；
2. 启用版本控制，防止误覆盖和误删除立即变成永久丢失；
3. 为历史版本配置符合业务保留期的生命周期规则；
4. 对高价值课程启用跨区域复制，或定期把清单和对象复制到独立 Bucket；
5. 开启 OSS 日志、异常删除和容量告警；
6. 定期抽查 `MediaAsset.objectKey` 对应对象存在且大小一致。

恢复媒体时先恢复对象，再恢复 MongoDB。对象 Key 必须保持不变，否则现有 MediaAsset 无法定位文件。不要把 Bucket 临时改为公共读来做恢复；继续使用私有权限和短期签名。

使用本地存储时，备份 `LOCAL_STORAGE_PATH` 指向的实际目录（默认 `./uploads`）。按相同对象键恢复到独立目录，核对大小、校验值与访问权限。媒体副本和 `covers` 分开核对。

## 5. 服务器、Vercel 与密钥

Vercel 部署历史不是完整密钥备份。至少在受控密码库中维护以下变量的名称、归属环境、轮换日期和负责人：

- `APP_URL`、`MONGODB_URI`、`AUTH_SECRET`；
- OSS RAM/STS 配置；
- SMTP 配置；
- 仅旧交易版本涉及的 XorPay AID 与 App Secret；
- Observability Webhook URL 与签名 Secret。

同步留存 `scripts/daily` 和 `scripts/editorial` 对应的服务单元版本、工作目录软链及覆盖配置。记录 `/etc/blog-daily.conf`、`/etc/blog-editorial.conf` 中的目录映射、`BLOG_SITE_URL`、`BLOG_PRODUCT_URLS` 和首次执行下限 `BLOG_EDITORIAL_FROM`。按 [ADR 0018](decisions/0018-model-editor.md) 单独管理可选 Relay 配置和密钥文件，清单只写引用。演练不载入正式环境文件，不提供模型凭据。

不要在备份中记录明文用户密码、Session Cookie 或一次性身份令牌。恢复到新环境时优先生成新 `AUTH_SECRET`；如果必须保留现有 Session，需要保留旧 Secret，但应评估泄露风险并安排轮换。

## 6. 隔离恢复与回退清单

至少每季度演练一次。先用下方离线用例复查文件与路由，再分别记录完整环境的验收结果。

### 离线复跑

在已安装依赖的 Blog 根目录执行。清空继承的业务变量，禁用 Vite 环境文件加载，限一个测试工作进程。

```bash
env -i PATH="$PATH" NODE_ENV=test LANG=en_US.UTF-8 node --input-type=module -e '
import { startVitest } from "vitest/node";
await startVitest("test", ["tests/blog/recovery.test.ts"],
  { run: true, maxWorkers: 1, fileParallelism: false, cache: false }, { envDir: false });
'
```

[恢复用例](../tests/blog/recovery.test.ts) 在临时目录创建虚构快照，复制到空目标，逐文件比对并检查私有权限。它隔离三个目录变量和静态内容根目录，替换数据库文档查询与站点配置，在进程内验证精选来源、原创、指南、连续修订、公开索引、双语 RSS 和配图降级。测试结束清除临时副本。无需起站、连接外部服务、执行投递或启动定时器。该结果不证明实际主机的账号隔离、定时任务、数据库和媒体恢复成功。

### 完整环境验收

- [ ] 新建隔离的 test 目标。核实文件挂载、服务账号、端口、域名、数据库、对象存储和凭据实际指向。禁止访问正式资源，关闭外发、定时任务和自动重试。不要用生产配置或仅凭环境名判定隔离。演练只用虚构数据。
- [ ] 先恢复或只读挂载媒体副本，再恢复到新数据库。解包匹配的发布版本，将四个持久目录还原到空路径，逐项比对清单。在启动前明确指定 `BLOG_DAILY_DIR`、`BLOG_EDITORIAL_DIR`（指向 `live` 本身）、`BLOG_COVER_DIR`。以站点账号验证公开目录可读不可写、`private` 不可读。使用隔离配置启动本地站点或 Preview。
- [ ] 以快照时间和首次执行下限推算最近到期任务。北京时间每日 09:00 为精选，周二、周五 10:00 为原创，周三 10:00 为文档，每月 1 日 11:00 为月审。核对首页、`/daily`、`/blog/ai-daily-日期`、`/bookmarks` 和 `/api/library` 中的链接、标题和来源。确认同名 MDX 只展示一次，未来或损坏的 JSON 没有混入公开结果。对照文件清单检查被跳过的记录。
- [ ] 核对 `/blog/engineering-日期` 和有新增稿时的 `/blog/guide-日期`、`/docs`、索引及 `/sitemap.xml`。按文件名顺序抽查文章、章节页面和章节 API 的修订结果。仅唯一匹配的原句可替换，核对报告中跳过的编辑。公开输出不得包含私有草稿、报告或验收内容。
- [ ] 解析 `/feed.xml` 和 `/en/feed.xml`，检查 XML 有效、条目非空、语言和自链接正确。中文源应包含本期精选、原创及已新增指南，链接和 GUID 唯一并指向隔离站点。英文源核对英文文章及案例，不能混入只有中文的精选。绕开旧缓存或等待一小时再复查。
- [ ] 从 `/api/library` 取字段复算 key，检查 `/artwork/[key]` 返回 SVG 且 `X-Illustration: generated`。仅在临时副本模拟缺图或坏图，预期为 `preview`，正文和订阅仍可读。记录待补图项，恢复副本后复查。正式图缓存一天、临时图一分钟，读图无需调用模型。
- [ ] 核验 `/api/health?deep=1` 的数据库状态和 `/admin` 失败队列，复查数据库、存储、邮件及历史支付异常。比对用户、课程、章节、订单、支付事件、权益、媒体和学习记录总数。索引若为 `partial: true`，单独记录文档库降级，不能仅凭文章可读判定全站已恢复。
- [ ] 按 [ADR 0013](decisions/0013-open-learning.md) 以访客抽查公开课及原会员课，核实登录后的个人进度与后台权限。历史订单及权益按需只读核对，保持交易、支付回调与邀请码接口停用。仅旧交易版独立演练需抽查单课订单及模拟回调幂等，禁止向正式支付平台发送回调。

### 失败处置和记录

- [ ] 不一致时暂停切换，保留回退点。将问题文件和配对记录移入受限隔离区，核对后续修订依赖。必要时切回上一版应用和匹配的数据副本，重复上述验收。不要用重新发布、补图或补写 `.done` 掩盖缺失。
- [ ] 演练结束保持任务关闭，销毁临时副本。实际恢复另行核准切换，先确认时区、首次执行下限、最近已验收时段及持久定时器可能补跑的任务，再逐项恢复。配图任务会消耗模型额度，最后单独确认。
- [ ] 留下脱敏记录，注明快照编号、版本、目标隔离证据、恢复点与起止时间、实际 RPO/RTO、文件数及校验差异、文章可访问性、私有报告状态、双语 RSS 和配图结果、缺失对象、回退结果、未验证项与修复负责人。

## 7. 管理员数据导出

登录管理员后台后可点击“导出运营数据”，或访问：

```text
GET /api/admin/export
```

接口返回最多每类 10,000 条的 JSON 快照，并强制 `private, no-store`。导出用于审计和迁移查看，不包含密码哈希、Session、身份令牌、限流记录或支付回调摘要，也不包含服务器持久目录。导出包含用户邮箱、订单和权益等个人数据，应加密保存、限制访问并在用途结束后删除。大于该规模时应改用数据库流式导出，不应继续增大 Serverless Function 内存载荷。

官方参考：

- [MongoDB Atlas 备份架构建议](https://www.mongodb.com/docs/atlas/architecture/current/backups/)
- [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/)
- [阿里云 OSS 版本控制对象操作](https://help.aliyun.com/zh/oss/user-guide/manage-objects-in-a-versioning-enabled-bucket)
- [阿里云 OSS 跨区域复制](https://help.aliyun.com/zh/oss/user-guide/cross-region-replication-overview/)
