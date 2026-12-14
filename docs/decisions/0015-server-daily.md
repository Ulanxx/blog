# 0015 每日精选由服务器独立发布

状态为 Accepted。

## 执行与数据

每天北京时间 09:00，systemd 启动独立用户运行 Python 3.11 标准库脚本。重启后补查当日，09:00 之前不提前发，失败间隔 20 分钟重试。当日已有 MDX 或 JSON 时仅核验线上结果。无需个人电脑、模型密钥、数据库写权限、Git 凭据或每日构建。

采集官方 RSS、GitHub 正式版本、论文与技术媒体。Google 和 X 的公开检索只为已有候选提供排序信号，零命中会记入日志。只允许固定源的 HTTPS 同主机跳转。优先一天内的内容，允许扩展至 72 小时。核对原文标题、出版方与来源日期，过滤重复链接、相似标题、同型号和不适合的选题。每期选 3 至 5 个主题，少于三条就失败重试。按主题生成中文阅读提示和练习，可带有出处的短摘录。导读为规则匹配，不能替代人工事实复核。

以日期命名的 JSON 经同目录临时文件和硬链接一次创建，不覆盖已发稿。站点动态读取，Zod 校验，React 按文本渲染，每条生成一个书签。历史 MDX 保持优先。生产默认路径 /var/lib/blog-daily，应纳入服务器数据备份。仅发布用户可写，站点只读。站点部署和回滚不会删除新稿。出错时先停止定时器和服务，将问题文件移出目录再复核。

## 安装与排查

1. 新建无登录权限的系统用户及同名组 blog-daily。将 scripts/daily 下的 service、timer 安装到 /etc/systemd/system。用服务 drop-in 的 [Service] 段配置 WorkingDirectory，指向生产当前版本的稳定软链。/etc/blog-daily.conf 只需 BLOG_SITE_URL，填写公开站点 HTTPS 地址。无需载入应用密钥。脚本由发布包更新，单元文件变动需重新安装。
2. 运行 systemctl daemon-reload 和 systemd-analyze verify blog-daily.service blog-daily.timer。可先在站点根目录运行 python3 -Bu scripts/daily/publish.py --preview，仅预览，不写入。
3. 运行 systemctl enable --now blog-daily.timer。用 systemctl list-timers blog-daily.timer 核对下次执行时间。systemctl start blog-daily.service 可手动补查当日。核验首页、专栏、搜索、RSS、正文和书签后才记录成功。
4. journalctl -u blog-daily.service 查看结果。线上核验失败时先检查站点可用性、目录权限和数据格式，已存在文件不会自动改写。定时器停用期间可同时停止服务，避免待执行的重试。日志不会推送到个人聊天。
5. 本地和 CI 使用 python3 -B scripts/daily/test_daily.py 和 npm run check。集成测试用 BLOG_DAILY_DIR 指向隔离目录，禁止把测试文章写入生产。
