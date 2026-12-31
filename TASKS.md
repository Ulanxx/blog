# 开发任务

- DONE：修复 Blog 发布检查报告的依赖问题，将应用和共享数据库包的 Mongoose 统一到 9.13.5，同步 npm 和 pnpm 锁文件并核对两套依赖审计。

- DONE：英文博客正文随页面一起输出，禁用脚本也能阅读。用两篇 Memory 文章回归检查标题、表格和链接。

- DONE：发布 Memory v0.2.0 双语文章与配图，用四页样稿评审记录说明折页选页同步、决策库人工确认、一次性例外和出处查询。

- DONE：新增 Agent 学习路线专题，按三条主线、基础、手写与工程进阶整理外部课程入口，接入实践文档目录。

- DONE：发布 Memory 中英文开源文章，补齐配对语言入口、英文首页、搜索、RSS 和站点地图。

- DONE：中英文引用评估案例加入折页门店数据练习。部署仓库变量 ZHEYE_ORIGIN 提供公开 HTTPS 站点地址，本地构建使用 NEXT_PUBLIC_ZHEYE_ORIGIN，缺省隐藏。

- DONE：新增 Agent 回放专题、六篇播客交付实践文档与浏览器分组实验，接入文档目录、首页、博客和搜索。

- DONE：按公开内容生成独立配图，后台定时补图和失败重试；博客新增分类，文档支持专题目录与图文索引。见 ADR 0019。

- DONE：首页改为可翻期的每日精选、最新文章、外循环连载目录和实践文档，新增十张插画，分区去重，保留按日轮换的跨专栏文档。

- DONE：复核六篇外循环实践的案例、流程与重复内容；修正原理图的文字裁切和窄屏缩放问题。

- DONE：加深六篇「Agent 外循环实践」文档，补充机制图、虚构案例、评估口径及执行和回退细节，保留原链接。

- DONE：新增「Agent 外循环实践」六篇通用文档与文档页入口，使用虚构案例串联观察、评估、反思、知识、回归和上线观察。

- IN PROGRESS：服务器模型写作、来源核验与审稿，见 ADR 0018。

- DONE：支持外循环文档定时新增、审阅内容池、去重、验收和后续修订，见 ADR 0017。
- IN PROGRESS：继续补齐外循环博客和文档选题，扩充服务器审阅内容池。

- DONE：首页按北京时间轮换往期精选和跨专栏文档，根据内容主题选择已有封面，新增 Agent 外循环专题与实践内容。

- DONE：原创文章与文档共用 Markdown 排版，修复代码贴边、段落间距缺失和长代码撑宽手机页面的问题，宽表格可独立横向滚动。

- DONE：原创正文支持本地原理图与可筛选的延迟分布，定时原创的本机投递和服务器实验稿使用同一套深度检查。

- DONE：统一 Blog 包名、导出文件名和新邀请码前缀。保留旧邀请码校验、访客播放进度和已发布的文章链接。

- DONE：原创、文档维护与月审优先读取本机稿件，服务器独立执行并校验，见 ADR 0016。

- DONE：每日精选由服务器定时采集、核验并直接发布，支持失败重试与独立部署目录，见 ADR 0015。

- DONE：仓库统一使用 `Ulanxx/blog`，同步克隆地址、状态徽章、发布命令和课程导入说明。

- DONE：修正接口路径审计误报，核对传递依赖许可，同步两套锁文件并补充每日精选发布检查。

- DONE：移除三篇历史归档，扩充创刊号，新增主题书签与浏览器本地收藏。

- DONE：移除管理员顶栏的「后台」入口，保留原有后台权限和每日精选发布流程。

- DONE：重做 Blog 首页、栏目、文章和文档阅读界面。新增公开内容搜索、响应式目录和原创插画。

- DONE：站点更名 ZMZAI Blog，新增 AI 每日精选与文档入口，旧课程链接跳转至 /docs。

- DONE：牧之所有已发布内容永久免费、免登录，停用支付与邀请码，见 ADR 0013。下方各阶段保留历史记录。

状态约定：`TODO`、`IN PROGRESS`、`BLOCKED`、`DONE`。

## Phase 0：边界与治理

- DONE：创建无私有 Git 历史的新仓；
- DONE：归档现状分析、迁移映射和目标拓扑；
- DONE：明确 v0.1 核心、可选和不进入范围；
- DONE：建立安全基线和仓库协作规则；
- DONE：正式英文展示名使用 `mdldm Knowledge Kit`，见 ADR 0001；
- DONE：公共核心采用 Apache-2.0，见 ADR 0002；
- DONE：v0.1 同时支持全站订阅会员与单课购买，见 ADR 0003；
- DONE：为旧站功能补齐 `core / optional / private / drop` 清单。

退出条件：产品名、许可证、v0.1 权益范围均有正式决策记录。

## Phase 1：应用骨架

- DONE：初始化 Next.js、React、TypeScript 和 Tailwind；
- DONE：建立 `modules/`、`providers/`、`config/` 模块边界；
- DONE：接入 MongoDB Adapter；
- DONE：实现 Feature Flags 和站点配置；
- DONE：加入 `.env.example`、Docker Compose 和配置校验；
- DONE：实现 `create-admin`、`seed-demo` 和 `check-config`；
- DONE：建立 Lint、类型检查、单测、构建和 E2E CI。

退出条件：在无支付、OSS、SMTP 配置时可启动 Demo 站。

## Phase 2：课程交付闭环

- DONE：Series、Course、CourseMaterial 和 CourseProgress；
- DONE：后台系列与课时管理；
- DONE：统一 MediaAsset；
- DONE：Local Storage Provider；
- DONE：本地 MP4 播放和安全下载；
- DONE：断点续播和系列进度；
- DONE：发布前媒体可用性校验。

退出条件：管理员能发布一节课，普通用户能观看、续播和下载授权资料。

## Phase 3：身份与权益

- DONE：唯一邮箱注册入口；
- DONE：邮箱验证、登录、退出、找回和修改密码；
- DONE：服务端固定新用户角色；
- DONE：Cookie、CSRF、CORS、安全 Header 和 MongoDB 共享速率限制；
- DONE：Entitlement 模型与统一鉴权服务；
- DONE：`public / registered / member / course / series` 权限矩阵；
- DONE：邀请码授予权益；
- DONE：越权与到期回收测试；
- DONE：Vercel、MongoDB Atlas、阿里云 OSS 与 SMTP 配置文档。

退出条件：权限矩阵通过自动化测试，越权请求全部失败。

## Phase 4：交易与支付

- DONE：Product、Order、OrderItem 和 PaymentEvent；
- DONE：服务端 SKU 定价；
- DONE：Manual Payment Provider；
- DONE：Mock Payment Provider；
- DONE：XorPay Adapter；
- DONE：Webhook 验签、幂等和失败重放；
- DONE：支付与授权事务边界；
- DONE：订单后台。

退出条件：客户端无法篡改金额，重复回调不会重复授予权益。

## Phase 5：后台与监控

- DONE：用户、课程、订单、权益、媒体和学习数据总览；
- DONE：支付、转码、邮件和存储失败队列；
- DONE：`/api/health`；
- DONE：结构化日志和 ErrorReporter；
- DONE：通用 Webhook 告警；
- DONE：数据导出、备份和恢复说明。

退出条件：管理员无需查看服务器日志即可发现主要故障。

## Phase 6：公开发布

- DONE：部署使用 `blog` 服务名，沿用原有数据库、对象存储和会话配置。

- DONE：共享模型固定使用共享包仓库的 `db-v0.1.1`，同步 npm 和 pnpm 锁文件，兼容创建管理员和初始化演示数据的脚本。

- DONE：全新环境 15 分钟安装测试；
- DONE：虚构 Demo 数据、截图和演示课程；
- DONE：部署、Provider、升级、备份和回滚文档；
- DONE：依赖、安全、隐私和密钥扫描；
- DONE：贡献指南、Issue 模板和 Release 流程；
- DONE：发布 `v0.1.0`。

退出条件：陌生贡献者只读 README 即可跑通发布和学习主流程。

## Phase 7：自有站点定制（牧之知识产品）

基于公开底座的二次开发，面向「牧之知识产品」实例。

- DONE：仓库迁至 Ulanxx，更新克隆地址、徽章、站点介绍与页脚署名，保留现有域名和统一登录。
- DONE：浏览器标签页统一使用白底墨黑云朵图标，页面内的品牌标识保持原样。
- DONE：全站品牌标识改为 `muzhi` / 牧之知识产品（Cookie、邀请码前缀、localStorage、Webhook 头与 payload、导出文件名、邮件标题、数据库名），同步 12 处测试断言；
- DONE：杂志编辑部视觉改版（纸感底/墨色字/荧光绿点缀）；修复 `@layer base` 层叠 bug（此前 `a { color: inherit }` 使链接文字色工具类静默失效）与 16 处强调色低对比；
- DONE：前台导航感知登录态并补登出入口（此前登出仅在管理员面板）；
- DONE：免费免登博客（MDX + frontmatter zod 校验 + GFM），`/feed.xml`、sitemap、robots 全套 SEO，接入 `remark-frontmatter` 剥离 YAML 头；
- DONE：文档型付费课程，见 ADR 0012——Course 加 `contentType`、章节独立成表、付费章正文零泄漏、逐章阅读进度、页内付费墙复用 CheckoutPanel、发布校验按类型分支、后台章节编辑；权益/支付/邀请码链路零改动复用；
- DONE：E2E 覆盖文档课全流程（建课加章、试读公开、付费 403 零泄漏、授权解锁、逐章进度）。

退出条件：站点能以「免费博客建信任 → 文档/视频付费课变现」的闭环运行，付费文字不在任何未授权响应中泄漏。
