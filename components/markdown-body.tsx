import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownBody({
  children,
  components,
}: {
  children: string;
  components?: Components;
}) {
  return (
    <div className="markdown-body">
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
          ...components,
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
