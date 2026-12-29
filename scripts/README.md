# Scripts

当前提供：

- `create-admin`：受控创建首个管理员；
- `seed-demo`：导入虚构示例课程；
- `seed-agent-course` / `seed-agent-course-advanced` / `seed-harness-course`：把 `docs/tutorial*` 三部曲教程入库（幂等）；生产库在 HK 主机本机，需先起隧道：`ssh -f -N -L 27917:127.0.0.1:27017 root@<HK_HOST>`，再 `MONGODB_URI='mongodb://127.0.0.1:27917/muzhi_production?directConnection=true' npx tsx scripts/seed-harness-course.ts`；
- `check-config`：启动前检查配置；
- [数据备份与恢复](../docs/BACKUP_AND_RECOVERY.md)列出定时任务的持久目录、数据库和媒体备份要求，并提供虚构快照的离线演练命令。

脚本默认应可重复执行，并在破坏性操作前明确目标和影响。

`seed-demo` 需要先存在一个受控管理员，并在检测到 ffmpeg 时生成完全合成的 Demo MP4。