# 0016 原创、文档修订与月审的定时发布

已采纳，2026-12-14。

## 任务与归属

本机仅投递草稿，服务器定时取当日对应类型的文件。原创周二和周五 10 点，文档周三 10 点，月审每月 1 日 11 点，均为北京时间。投递截止于各自执行时刻。定时器持久化，开机后补查同类型最近一个到期时段，首次启用前的任务不补发。不同任务通过文件锁串行执行。任务按日期和类型唯一标识，原子创建，验收失败每 20 分钟重试。已经写入的内容只重新验收。

提交入口使用已有 SSH 通道，以无登录权限的 blog-editorial 用户在当前发布根目录执行 python3 -Bu scripts/editorial/job.py。命令的两个参数分别为动作和任务类型 original、docs 或 review。status 检查窗口，submit 从标准输入接收当日稿件，posts 获取当前公开文章的可编辑正文，latest 查看最近报告。preview 只读核验和预览，run 仅供定时器运行。站点地址取 BLOG_SITE_URL，产品公开入口为 BLOG_PRODUCT_URLS 中的空格分隔地址。没有对公网开放写接口。

- original 使用 date、kind、title、summary、body，正文是 Markdown。新稿在投递和创建正式文件前统一检查篇幅、章节、表格、复现内容与出处，规则见 content/maintenance.md。缺稿时先用六组独立程序合写一次排障专题，随后用公开依赖发布记录重放巡检日与断点恢复实验。外部样本不可用时用站内订阅源复算。只执行内置样例，不运行投稿中的脚本。已有正式文件继续只做发布验收。
- figure 与 latency 围栏仅由站内组件渲染，分别使用审核过的本地图和受限数值。原始 HTML 和远程图片继续禁用。无法识别的图名与格式错误的数据保留为可读的代码块。
- docs 与 review 使用 date、kind、report、changes。每项修订提供 target、before、after。target 使用 chapter: 加章节 ID，月审还允许 post: 加非日报文章 slug。仅替换唯一匹配的原文。前文已变更时跳过并记录。客户端页面和章节 API 应用相同规则。禁止执行外部 MDX 或自动删除数据。
- 周检和月审始终检查公开文档目录、各章节、版本标记、链接与固定手册测试，记录产品入口的公开标题和描述变化。月审额外检查非日报文章。服务器保守修复可信来源同主机可确认的永久迁移。短时中断、版本语义变化、需淘汰的旧文等进入人工或后续本机复核。无更新可提交空 changes，报告留在私有区。

## 运维

将 scripts/editorial 中的 service 和三个 timer 安装到 systemd。服务模板配置 WorkingDirectory 指向生产当前版本的稳定软链，环境文件 /etc/blog-editorial.conf 提供站点地址、可选产品地址和首次执行下限 BLOG_EDITORIAL_FROM（YYYY-MM-DD）。创建同名系统用户、组和 StateDirectory。运行 daemon-reload，验证三个实例后分别 enable --now。通过 systemctl list-timers 和 journalctl 检查执行。

/var/lib/blog-editorial/live 存放已生效的 JSON，private 仅任务用户可读，存放草稿、报告、锁和验收记录。两个目录应一起备份。站点使用 Zod 校验，按文件名排序，跳过未来或损坏记录。撤回前停对应任务，将问题文件连同相关记录移出目录，核对依赖它的后续修订。不会写入生产数据库、修改阅读进度或改写 Git 历史。测试使用独立的 BLOG_EDITORIAL_DIR 作为 live 目录。此前每日精选继续使用独立目录和任务。
