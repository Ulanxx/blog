import type { PublicRuntimeConfig } from "@/config/env";

const providerLabels: Array<{
  key: keyof PublicRuntimeConfig["providers"];
  label: string;
}> = [
  { key: "storage", label: "Storage" },
  { key: "email", label: "Email" },
  { key: "transcode", label: "Transcode" },
  { key: "observability", label: "Observability" },
];

export function RuntimePanel({
  runtime,
}: {
  runtime: PublicRuntimeConfig;
}) {
  return (
    <aside
      aria-label="当前运行配置"
      className="surface overflow-hidden p-1.5"
    >
      <div className="rounded-[0.7rem] bg-[var(--color-surface-strong)] px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[var(--color-muted)]">RUNTIME</p>
            <h2 className="mt-1 text-base font-semibold">本地优先基线</h2>
          </div>
          <span className="rounded-md bg-[var(--color-surface)] px-2.5 py-1 font-mono text-xs text-[var(--color-success)]">
            configured
          </span>
        </div>
      </div>

      <dl className="px-5 py-2">
        {providerLabels.map(({ key, label }) => (
          <div
            className="grid grid-cols-[1fr_auto] gap-4 border-b border-[var(--color-line)] py-3 last:border-b-0"
            key={key}
          >
            <dt className="font-mono text-xs text-[var(--color-muted)]">{label}</dt>
            <dd className="font-mono text-xs font-semibold">
              {runtime.providers[key]}
            </dd>
          </div>
        ))}
      </dl>

      <div className="m-1.5 rounded-[0.7rem] border border-[var(--color-line)] px-4 py-3 text-sm text-[var(--color-muted)]">
        MongoDB 在脚本或深度健康检查时连接，页面构建不依赖数据库在线。
      </div>
    </aside>
  );
}
