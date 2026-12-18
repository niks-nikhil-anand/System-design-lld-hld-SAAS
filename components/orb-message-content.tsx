import type { ReactNode } from "react";

function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\((?:https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return <>{parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)$/);
    if (link) return <a key={index} href={link[2]} target={link[2].startsWith("http") ? "_blank" : undefined} rel={link[2].startsWith("http") ? "noreferrer" : undefined}>{link[1]}</a>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return <span key={index}>{part}</span>;
  })}</>;
}

export function FormattedMessage({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?```)/g);
  return <div className="orb-message-markdown">{blocks.map((block, index) => {
    if (block.startsWith("```") && block.endsWith("```")) {
      const code = block.slice(3, -3).replace(/^\w+\n/, "");
      return <pre key={index}><code>{code}</code></pre>;
    }
    const lines = block.split("\n");
    const output: ReactNode[] = [];
    for (let lineIndex = 0; lineIndex < lines.length;) {
      const line = lines[lineIndex];
      if (!line.trim()) { lineIndex += 1; continue; }
      const heading = line.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        const HeadingTag = `h${heading[1].length + 1}` as "h2" | "h3" | "h4" | "h5";
        output.push(<HeadingTag key={`${index}-h-${lineIndex}`}><InlineMarkdown text={heading[2]}/></HeadingTag>);
        lineIndex += 1;
        continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        const items: string[] = [];
        while (lineIndex < lines.length && /^\s*[-*+]\s+/.test(lines[lineIndex])) items.push(lines[lineIndex++].replace(/^\s*[-*+]\s+/, ""));
        output.push(<ul key={`${index}-ul-${lineIndex}`}>{items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item}/></li>)}</ul>);
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (lineIndex < lines.length && /^\s*\d+\.\s+/.test(lines[lineIndex])) items.push(lines[lineIndex++].replace(/^\s*\d+\.\s+/, ""));
        output.push(<ol key={`${index}-ol-${lineIndex}`}>{items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item}/></li>)}</ol>);
        continue;
      }
      const paragraph: string[] = [];
      while (lineIndex < lines.length && lines[lineIndex].trim() && !/^#{1,4}\s+/.test(lines[lineIndex]) && !/^\s*[-*+]\s+/.test(lines[lineIndex]) && !/^\s*\d+\.\s+/.test(lines[lineIndex])) paragraph.push(lines[lineIndex++]);
      output.push(<p key={`${index}-p-${lineIndex}`}>{paragraph.map((part, partIndex) => <span key={partIndex}>{partIndex > 0 && <br/>}<InlineMarkdown text={part}/></span>)}</p>);
    }
    return output;
  })}</div>;
}
