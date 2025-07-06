import { LuShare2, LuStar } from "react-icons/lu";
import ReactMarkdown from "react-markdown";

interface Conversation {
  id: string;
  title: string;
  preview: string;
  content: string;
  isFavorite: boolean;
  timestamp: Date;
}

const Conversations = ({
  conversations,
  shareConversation,
  toggleFavorite,
  selectedConversation,
}: {
  conversations: Conversation[];
  shareConversation: (conversationId: string) => void;
  toggleFavorite: (conversationId: string) => void;
  selectedConversation: string;
}) => {
  const selectedConv = conversations.find((c) => c.id === selectedConversation);

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Conversation Header */}
      <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          {selectedConv?.title || "Chat"}
        </h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => shareConversation(selectedConversation)}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title="Share conversation"
          >
            <LuShare2 size={16} />
          </button>
          <button
            onClick={() => toggleFavorite(selectedConversation)}
            className={`p-2 transition-colors ${
              selectedConv?.isFavorite
                ? "text-yellow-500 hover:text-yellow-600"
                : "text-gray-400 hover:text-gray-600"
            }`}
            title="Add to favorites"
          >
            <LuStar
              size={16}
              className={selectedConv?.isFavorite ? "fill-current" : ""}
            />
          </button>
        </div>
      </div>

      {/* Conversation Content */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        <div className="max-w-2xl mx-auto space-y-4">
          {selectedConv?.content
            .split("\n\n")
            .filter((msg) => msg.trim())
            .map((msg, index) => {
              const [user, ...rest] = msg.split(": ");
              const text = rest.join(": ");
              const isUser = user === "You";

              return (
                <div
                  key={index}
                  className={`flex items-start space-x-2 ${
                    isUser ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isUser && <span className="text-gray-400 text-sm">👤</span>}
                  <div
                    className={`p-2 rounded-lg ${
                      isUser
                        ? "bg-blue-100 text-blue-900"
                        : "bg-white text-gray-900"
                    } max-w-[70%] break-words`}
                  >
                    <ReactMarkdown>{text}</ReactMarkdown>
                  </div>
                  {isUser && <span className="text-gray-400 text-sm">👤</span>}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

export default Conversations;
