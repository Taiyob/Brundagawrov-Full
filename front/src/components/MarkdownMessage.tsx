import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { LLMOutputComponent } from "@llm-ui/react";

export const MarkdownComponent: LLMOutputComponent = ({ blockMatch }) => {
  return (
    <div className="prose max-w-full">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {blockMatch.output}
      </ReactMarkdown>
    </div>
  );
};
