import { Fragment } from "react";

export function Markdown({ content }: { content: string }) {
  const blocks = content.split(/\n\n+/);
  return (
    <div className="space-y-3">
      {blocks.map((block, i) => (
        <Block key={i} text={block} />
      ))}
    </div>
  );
}

function Block({ text }: { text: string }) {
  const lines = text.split("\n");

  // Bullet list
  if (
    lines.some((l) => l.match(/^[-*] /)) &&
    lines.every((l) => l.match(/^[-*] /) || l.trim() === "")
  ) {
    const items = lines.filter((l) => l.match(/^[-*] /));
    return (
      <ul className="space-y-2 pl-1">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5 text-base leading-relaxed">
            <span className="text-accent/50 mt-[5px] shrink-0 text-[10px] select-none">
              ▸
            </span>
            <span className="text-foreground/85">
              <InlineMarkdown text={item.replace(/^[-*] /, "")} />
            </span>
          </li>
        ))}
      </ul>
    );
  }

  // Numbered list
  if (
    lines.some((l) => l.match(/^\d+\. /)) &&
    lines.every((l) => l.match(/^\d+\. /) || l.trim() === "")
  ) {
    const items = lines.filter((l) => l.match(/^\d+\. /));
    return (
      <ol className="space-y-2 pl-1">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5 text-base leading-relaxed">
            <span className="text-dim text-sm font-mono mt-[1px] shrink-0 w-5 text-right select-none">
              {i + 1}.
            </span>
            <span className="text-foreground/85">
              <InlineMarkdown text={item.replace(/^\d+\. /, "")} />
            </span>
          </li>
        ))}
      </ol>
    );
  }

  // Regular paragraph
  return (
    <p className="text-base leading-relaxed text-foreground/85">
      <InlineMarkdown text={text.replace(/\n/g, " ")} />
    </p>
  );
}

function InlineMarkdown({ text }: { text: string }) {
  const regex = /(\*\*(.+?)\*\*)|(\*(.+?)\*)|(`(.+?)`)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>
      );
    }

    if (match[1]) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {match[2]}
        </strong>
      );
    } else if (match[3]) {
      parts.push(
        <em key={key++} className="italic text-foreground/80">
          {match[4]}
        </em>
      );
    } else if (match[5]) {
      parts.push(
        <code
          key={key++}
          className="text-[14px] bg-elevated/80 px-1.5 py-0.5 rounded font-mono text-accent/80"
        >
          {match[6]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }

  return <>{parts}</>;
}
