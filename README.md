# ZMZAI Blog · Ulanxx

[![CI](https://github.com/Ulanxx/muzhi/actions/workflows/ci.yml/badge.svg)](https://github.com/Ulanxx/muzhi/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Ulanxx/muzhi/actions/workflows/codeql.yml/badge.svg)](https://github.com/Ulanxx/muzhi/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/Ulanxx/muzhi)](https://github.com/Ulanxx/muzhi/releases/latest)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

ZMZAI Blog 的文章、课程和资料永久免费，访客无需注册即可学习。登录后可以跨设备同步学习进度。

本项目基于 [mdldm-knowledge-kit](https://github.com/CzzzzzzJ/mdldm-knowledge-kit)（Apache-2.0）二次开发，在原项目核心底座上新增了 ZMZAI 品牌视觉、免费免登博客、开放式文档课程等功能。原项目由麦当 mdldm 发起。

> 当前版本：`v0.1.0 / Phase 6 public release`
>
> 本站已停用交易和邀请码。历史配置不会恢复收费，升级说明见 [ADR 0013](docs/decisions/0013-open-learning.md)。

## 内容栏目

首页展示最近一期 AI 每日精选。将带有「AI 每日精选」标签的 MDX 放入 content/blog，构建后自动出现在 /daily 和 RSS。原创文章列在 /blog，系统教程列在 /docs。

## 要解决的问题

帮助已经拥有内容或知识产品的创作者，搭建一个支持以下能力的独立知识站：

- 邮箱注册、登录、验证与找回密码；
- 系列、课时、视频、资料和发布管理；
- 安全播放、资料下载、断点续播和学习进度；
- 课程、用户、媒体与系统状态后台；
- 可替换的存储、邮件、转码和监控 Provider。

## v0.1 边界

第一版只聚焦“创作者发布知识产品，访客直接学习”的核心闭环。

第一版明确不包含：

- 麦当个人页面、真实用户数据和个人营销素材；
- 麦子、AI 网关和 sub2api；
- 返佣、提现和复杂营销自动化；
- 固定飞书知识库、VIP 群和个人 Webhook；
- 微信小程序、MDTI、M-Agent；
- 多租户 SaaS。

## 核心原则

1. 新仓白名单开发，不复制私有仓库历史。
2. 领域模块决定业务规则，Provider 只调用外部服务。
3. 没有第三方服务配置时，Demo 站仍应可运行。
4. 发布后的课程、视频和资料对所有访客开放。
5. 权限统一由 Entitlement 判定。
6. 所有媒体统一进入 MediaAsset。
7. 公共仓库只使用虚构 Demo 数据。

## 文档入口

- [项目定义](PROJECT.md)
- [开发任务](TASKS.md)
- [架构总览](ARCHITECTURE.md)
- [完整现状分析与目标拓扑](docs/analysis/知识站开源版-现状分析与目标拓扑-2026-07-23.md)
- [原项目 Phase 1 参考审视](docs/analysis/原项目Phase1参考审视-2026-07-24.md)
- [开发路线图](docs/ROADMAP.md)
- [本地开发](docs/DEVELOPMENT.md)
- [生产部署与第三方 Provider](docs/DEPLOYMENT.md)
- [虚构 Demo 与验收路径](docs/DEMO.md)
- [数据备份与恢复](docs/BACKUP_AND_RECOVERY.md)
- [升级与回滚](docs/UPGRADING.md)
- [Release 流程](docs/RELEASE.md)
- [更新日志](CHANGELOG.md)
- [第三方许可证说明](THIRD_PARTY_NOTICES.md)
- [安全基线](docs/SECURITY_BASELINE.md)
- [架构决策](docs/decisions/README.md)
- [贡献指南](CONTRIBUTING.md)

## 技术基线

- Next.js 15.5
- React 19.2
- TypeScript 5.9
- MongoDB / Mongoose 8
- Tailwind CSS 4
- 单仓模块化架构
- Local / 阿里云 OSS Storage
- Console / SMTP Email
- Structured Console / signed Webhook Observability

## 快速启动

```bash
git clone https://github.com/Ulanxx/muzhi.git
cd muzhi
pnpm install --frozen-lockfile
cp .env.example .env.local
openssl rand -hex 32
docker compose up -d mongodb
npm run check-config
npm run create-admin -- \
  --name "Admin" \
  --email "admin@example.com" \
  --password "replace-with-a-strong-password-2026"
npm run seed-demo
npm run dev
```

把 `openssl` 输出写入 `.env.local` 的 `AUTH_SECRET`，再打开 `http://localhost:3000`。Console Email 会把验证与找回链接打印在运行 `npm run dev` 的服务端终端。

运行示例导入后，打开 /courses 即可直接阅读、播放视频和下载资料。

## 生产部署与第三方平台

推荐生产组合：

| 能力 | 本地开发 | Vercel 推荐 |
| --- | --- | --- |
| Web | `npm run dev` | Vercel Next.js / Node.js 22 |
| 数据库 | Docker MongoDB | MongoDB Atlas |
| 媒体 | Local Storage | 阿里云 OSS 私有 Bucket |
| 邮件 | Console Email | SMTP / 阿里云邮件推送 |
| 监控 | Structured Console | 签名 Webhook |

### 1. Vercel

1. 从 Git 仓库导入项目，Framework 使用 Next.js，Node.js 选择 22；
2. 在 Project Settings → Environment Variables 分别配置 Preview 与 Production；
3. Production 的 `APP_URL` 必须是最终 HTTPS 域名；
4. 配置下面的 Atlas、OSS、SMTP 变量后重新部署；
5. 部署后访问 `/api/health?deep=1`，确认 MongoDB 为 `ok`。

Vercel Functions 存在请求和响应体限制，不能使用 Local Storage 持久保存课程视频。本项目在 OSS 模式下使用浏览器直传和鉴权后的 5 分钟签名读取，媒体字节不会穿过 Vercel Function。

### 2. MongoDB Atlas

1. 创建 Cluster 和专用 Database User；
2. 在 Network Access 配置应用来源；
3. 从 Connect → Drivers 复制 SRV URI 到 `MONGODB_URI`；
4. Preview 与 Production 使用不同数据库和账号；
5. 开启备份、成本告警并使用强随机密码。

Vercel 使用动态出口 IP。Atlas 的 Vercel 集成可能使用 `0.0.0.0/0`；采用时务必依赖 TLS、最小数据库权限和独立强密码，不能把 Atlas 登录账号当作数据库账号。

### 3. 阿里云 OSS

Bucket 必须设为私有并开启 Block Public Access。使用专用 RAM 身份，只授予目标 Bucket 前缀所需的 `GetObject`、`PutObject` 和 `DeleteObject` 权限：

```dotenv
STORAGE_PROVIDER=oss
OSS_REGION=oss-cn-hangzhou
OSS_BUCKET=replace-with-private-bucket
OSS_ENDPOINT=
OSS_ACCESS_KEY_ID=replace-with-ram-or-sts-key
OSS_ACCESS_KEY_SECRET=replace-with-secret
OSS_SESSION_TOKEN=
```

后台直传需要为正式域名配置 OSS CORS：

```text
Origins: https://你的正式域名
Methods: PUT, GET, HEAD
Allowed Headers: Content-Type
Expose Headers: ETag, Content-Length
```

Preview 域名应单独加入，不建议使用 `*`。从 Local 切换 OSS 不会自动迁移已有媒体，生产上传前先冻结 Provider 选择。

### 4. SMTP / 阿里云邮件推送

```dotenv
EMAIL_PROVIDER=smtp
EMAIL_FROM=Knowledge Kit <sender@example.com>
SMTP_HOST=smtpdm.aliyun.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=sender@example.com
SMTP_PASSWORD=replace-with-smtp-password
```

阿里云 SMTP 用户名必须与已配置发信地址一致；SMTP 密码不是阿里云账号密码。上线前完成发信域名、DNS 和发信地址验证。

### 5. 结构化日志与通用 Webhook 告警

默认配置会向服务端输出单行 JSON 结构化日志：

```dotenv
OBSERVABILITY_PROVIDER=console
```

生产环境建议把主要故障同步到自建 Vercel Function、自动化平台或告警中继：

```dotenv
OBSERVABILITY_PROVIDER=webhook
OBSERVABILITY_WEBHOOK_URL=https://alerts.example.com/hooks/zmzai
OBSERVABILITY_WEBHOOK_SECRET=replace-with-at-least-32-random-characters
```

Webhook 请求包含 `X-MDLDm-Timestamp` 与 `X-MDLDm-Signature`。接收方应使用原始请求体计算 `HMAC-SHA256(secret, timestamp + "." + rawBody)`，并拒绝超过 5 分钟的时间戳。不要把 Secret 放进 URL 或 `NEXT_PUBLIC_` 变量。

Slack、飞书、Teams 等平台通常有自己的消息格式和签名协议，不建议把平台机器人地址直接填入本项目。用一层 Vercel Function/Serverless 中继先校验本项目签名，再转换为目标平台格式；这样可以轮换目标平台 Webhook 而不改业务站配置。

邮件和存储错误会聚合到 `/admin` 的统一失败队列；未来转码 Provider 也使用同一类别。Sentry 目前只保留配置枚举，选择后会明确降级为 Console，不视为已接入。

### 6. 必填生产变量

```dotenv
NODE_ENV=production
APP_URL=https://your-domain.example
APP_NAME=ZMZAI Blog
MONGODB_URI=mongodb+srv://...
AUTH_SECRET=replace-with-at-least-32-random-characters
STORAGE_PROVIDER=oss
EMAIL_PROVIDER=smtp
```

运行 `npm run check-config` 会拒绝生产环境中的 HTTP `APP_URL`、不完整 OSS/SMTP/Webhook 配置和弱 `AUTH_SECRET`；MongoDB 指向本机时会提示该组合不能用于 Vercel。完整步骤、安全建议、Vercel 初始化管理员命令与官方文档链接见 [生产部署与第三方 Provider](docs/DEPLOYMENT.md)。

生产上线前同时配置 Atlas 与 OSS 备份，并实际做一次隔离恢复演练；管理员 JSON 导出不包含凭据，也不能替代完整备份。操作步骤见 [数据备份与恢复](docs/BACKUP_AND_RECOVERY.md)。

## 质量检查

```bash
npm run check
npm run release:audit
npm run test:e2e
```

`release:audit` 会检查公开仓库必需文件、本机绝对路径、疑似密钥、非示例邮箱、带凭据的 MongoDB URI、误提交运行数据与依赖许可证。CI 还会执行 `npm audit`，GitHub 仓库启用了 Dependabot、Secret Scanning、Push Protection、CodeQL 与私密漏洞报告。

`npm run check` 的生产构建使用隔离的 HTTPS 测试配置；正式部署仍须用真实环境变量单独运行 `npm run check-config`。

## 开发准备

开始实现前先阅读：

1. `PROJECT.md`
2. `ARCHITECTURE.md`
3. `TASKS.md`
4. `docs/SECURITY_BASELINE.md`
5. `AGENTS.md`

## License

本项目基于 [mdldm-knowledge-kit](https://github.com/CzzzzzzJ/mdldm-knowledge-kit)（Apache-2.0）二次开发。原项目核心代码底座（领域模型、Provider 抽象、支付幂等、权益判定、安全基线、测试套件）遵循 Apache License 2.0，详见 [NOTICE](NOTICE)。该许可证不授予 `mdldm`、麦当相关名称、Logo 或其他商标的额外使用权。
