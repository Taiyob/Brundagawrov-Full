/* eslint-disable react-hooks/rules-of-hooks */
import React from "react";
import {
  codeBlockLookBack,
  findCompleteCodeBlock,
  findPartialCodeBlock,
} from "@llm-ui/code";
import { markdownLookBack } from "@llm-ui/markdown";
import { useLLMOutput, useStreamExample } from "@llm-ui/react";
import { CodeBlock } from "./CodeBlock";
import { MarkdownComponent } from "./MarkdownMessage";

interface Conversation {
  id: string;
  content: string;
}
interface Props {
  conversations: Conversation[];
  selectedConversation: string | null;
}

export const LLMConversations: React.FC<Props> = ({
  conversations,
  selectedConversation,
}) => {
  if (!selectedConversation) return null;
  const conv = conversations.find((c) => c.id === selectedConversation);
  if (!conv) return null;

  // Debug: Show conversation content in console
  console.log("LLMConversations conv.content", conv.content);

  const { isStreamFinished, output } = useStreamExample(conv.content);
  const { blockMatches } = useLLMOutput({
    llmOutput: output,
    isStreamFinished,
    fallbackBlock: {
      component: MarkdownComponent,
      lookBack: markdownLookBack(),
    },
    blocks: [
      {
        component: CodeBlock,
        findCompleteMatch: findCompleteCodeBlock(),
        findPartialMatch: findPartialCodeBlock(),
        lookBack: codeBlockLookBack(),
      },
    ],
  });

  // Debug: Show blockMatches in console
  console.log("LLMConversations blockMatches", blockMatches);

  return (
    <div className="space-y-4">
      {blockMatches.length === 0 ? (
        <div className="text-gray-400">No output found.<br/>conv.content:<pre>{conv.content}</pre></div>
      ) : (
        blockMatches.map((bm, idx) => {
          const C = bm.block.component;
          return <C key={idx} blockMatch={bm} />;
        })
      )}
    </div>
  );
};
