// /* eslint-disable @typescript-eslint/no-unused-vars */
// import React, { MutableRefObject } from "react";

// interface Conversation {
//   id: string;
//   title: string;
//   preview: string;
//   content: string;
//   isFavorite: boolean;
//   timestamp: Date;
// }

// interface ChatMessagesProps {
//   conversations: Conversation[];
//   selectedConversation: string | null;
//   messagesEndRef: MutableRefObject<HTMLDivElement | null>;
// }

// const ChatMessages: React.FC<ChatMessagesProps> = ({
//   conversations,
//   selectedConversation,
//   messagesEndRef,
// }) => {
//   const conv = conversations.find((c) => c.id === selectedConversation);

//   if (!conv) return null;

//   const lines = conv.content.split("\n\n");

//   return (
//     <div className="flex flex-col gap-3 px-2 py-4">
//       {lines.map((line, idx) => {
//         const isUser = line.trim().startsWith("You:");
//         const isAI = line.trim().startsWith("AI:");

//         return (
//           <div
//             key={idx}
//             className={`flex ${
//               isUser ? "justify-end" : "justify-start"
//             } text-sm`}
//           >
//             <div
//               className={`px-4 py-2 rounded-lg max-w-[75%] whitespace-pre-wrap ${
//                 isUser
//                   ? "bg-green-100 text-right text-black"
//                   : "bg-gray-200 text-left text-black"
//               }`}
//             >
//               {line.replace(/^You:\s?|^AI:\s?/, "")}
//             </div>
//           </div>
//         );
//       })}
//       <div ref={messagesEndRef} />
//     </div>
//   );
// };

// export default ChatMessages;
