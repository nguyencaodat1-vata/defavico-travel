import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { parseRichText, type Inline } from "@/lib/text/rich-text";
import { SmartLink } from "./button-link";

function InlineNodes({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, i) => {
    if (node.type === "text") return <Fragment key={i}>{node.text}</Fragment>;
    if (node.type === "link") {
      return (
        <SmartLink key={i} href={node.href} className="text-gold-strong underline underline-offset-4">
          {node.text}
        </SmartLink>
      );
    }
    const Tag = node.type;
    return (
      <Tag key={i}>
        <InlineNodes nodes={node.children} />
      </Tag>
    );
  });
}

/** Hiển thị markdown giới hạn do nhân viên soạn (`lib/text/rich-text.ts`). */
export function RichText({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn("max-w-[68ch] space-y-5 leading-relaxed", className)}>
      {parseRichText(source).map((block, i) => {
        if (block.type === "heading") {
          const Tag = block.level === 2 ? "h2" : "h3";
          return (
            <Tag key={i} className={block.level === 2 ? "pt-4 text-3xl" : "pt-2 text-2xl"}>
              <InlineNodes nodes={block.children} />
            </Tag>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={i} className="list-disc space-y-2 pl-5 marker:text-gold">
              {block.items.map((item, j) => (
                <li key={j}>
                  <InlineNodes nodes={item} />
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "image") {
          // Ảnh trong bài có thể ở host bất kỳ nên không đi qua next/image.
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={i} src={block.src} alt={block.alt} loading="lazy" className="w-full rounded-sm" />;
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <InlineNodes nodes={line} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
