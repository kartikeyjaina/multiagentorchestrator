import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { cn } from "../lib/cn";

export function MarkdownRenderer({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      className={cn(
        "prose prose-invert max-w-none prose-headings:font-semibold prose-p:text-white/70 prose-a:text-cyan-300 prose-code:text-cyan-200",
        className,
      )}
    >
      {content}
    </ReactMarkdown>
  );
}
