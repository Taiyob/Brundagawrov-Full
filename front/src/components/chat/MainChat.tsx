/* eslint-disable @typescript-eslint/no-unused-vars */
import { useEffect, useRef, useState } from "react";
import Conversations from "./Conversations";
import Header from "./Header";
import InputChat from "./InputChat";
import NavigationTab from "./NavigationTab";
import SideBarChat from "./SideBarChat";
import WellCome from "./WellCome";
import { useAppSelector } from "../../redux/hooks";
import {
  selectCurrentToken,
  selectCurrentUser,
} from "../../redux/features/auth/userCredentialSlice";
import { toast } from "sonner";
import axios from "axios";

const WS_URL = "ws://172.252.13.71:5002";
const API_URL = "http://localhost:5002/api/chat";

interface Conversation {
  id: string;
  title: string;
  preview: string;
  content: string;
  isFavorite: boolean;
  timestamp: Date;
}

function MainChat() {
  const ws = useRef<WebSocket | null>(null);
  const latestConversationId = useRef<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"All" | "Favorites" | "Scheduled">(
    "All"
  );
  const [selectedConversation, setSelectedConversation] = useState<
    string | null
  >(null);
  const [inputValue, setInputValue] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [tokenCount, setTokenCount] = useState(0);

  // const tokenCount =
  //   inputValue.length > 0 ? Math.min(Math.ceil(inputValue.length / 10), 10) : 0;

  const user = useAppSelector(selectCurrentUser);
  const token = useAppSelector(selectCurrentToken);

  useEffect(() => {
    if (token && user?.id) {
      axios
        .get(`${API_URL}/${user.id}`)
        .then((response) => {
          if (Array.isArray(response.data.data)) {
            setConversations(response.data.data);
          } else {
            console.error("Unexpected response format:", response.data);
            toast.error("Failed to load conversations");
          }
        })
        .catch((error) => {
          console.error("❌ Failed to fetch conversations:", error);
          toast.error("Failed to load conversations");
        });
    }
  }, [token, user]);

  useEffect(() => {
    if (conversations.length > 0 && user?.email) {
      conversations.forEach((conversation) => {
        axios.post(
          `${API_URL}`,
          {
            title: conversation.title,
            content: conversation.content,
          },
          {
            headers: {
              Authorization: `${token}`,
            },
          }
        );
      });
    }
  }, [conversations, user]);

  // useEffect(() => {
  //   if (!token) {
  //     if (ws.current) ws.current.close();
  //     setConnected(false);
  //     return;
  //   }

  //   const socket = new WebSocket(WS_URL);
  //   ws.current = socket;

  //   socket.onopen = () => {
  //     setConnected(true);
  //     socket.send(JSON.stringify({ type: "authenticate", token }));
  //   };

  //   socket.onmessage = (event) => {
  //     try {
  //       const data = JSON.parse(event.data);
  //       if (data.type === "sessionCreated") {
  //         setSessionId(data.sessionId);
  //         toast.success("Connected to chat server");
  //       } else if (data.type === "message") {
  //         setConversations((prev) =>
  //           prev.map((conv) =>
  //             conv.id === latestConversationId.current
  //               ? {
  //                   ...conv,
  //                   preview: data.response?.substring(0, 50) || "No response",
  //                   content:
  //                     conv.content +
  //                     `\n\nAI: ${data.response || "No response"}`,
  //                 }
  //               : conv
  //           )
  //         );
  //       } else if (data.type === "error") {
  //         toast.error("Chat error", {
  //           description: data.message || "Failed to process message.",
  //         });
  //       }
  //     } catch (error) {
  //       toast.error("Chat error", {
  //         description: "Invalid message from server.",
  //       });
  //     }
  //   };

  //   return () => {
  //     if (ws.current) ws.current.close();
  //   };
  // }, [token]);

  useEffect(() => {
    if (!token) {
      if (ws.current) ws.current.close();
      setConnected(false);
      return;
    }

    const socket = new WebSocket(WS_URL);
    ws.current = socket;

    socket.onopen = () => {
      setConnected(true);
      socket.send(JSON.stringify({ type: "authenticate", token }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("WS message:", data);
        if (data.type === "sessionCreated") {
          setSessionId(data.sessionId);
          toast.success("Connected to chat server");
        } else if (data.type === "message") {
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === latestConversationId.current
                ? {
                    ...conv,
                    preview: data.response?.substring(0, 50) || "No response",
                    content:
                      conv.content +
                      `\n\nAI: ${data.response || "No response"}`,
                  }
                : conv
            )
          );
          setTokenCount(Number(data.tokenCount) || 0);
        } else if (data.type === "error") {
          toast.error("Chat error", {
            description: data.message || "Failed to process message.",
          });
        }
      } catch (error) {
        toast.error("Chat error", {
          description: "Invalid message from server.",
        });
      }
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [token]);

  const createNewTask = () => {
    setSelectedConversation(null);
    setInputValue("");
  };

  const toggleFavorite = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? { ...conv, isFavorite: !conv.isFavorite }
          : conv
      )
    );
  };

  const shareConversation = () => {
    toast.info("Share feature not implemented yet");
  };

  const sendMessage = () => {
    if (!ws.current || !connected || !inputValue.trim() || !token) return;

    let conversationId = selectedConversation;

    if (!conversationId) {
      const newConv: Conversation = {
        id: Date.now().toString(),
        title:
          inputValue.length > 50 ? inputValue.slice(0, 50) + "..." : inputValue,
        preview: "Processing your request...",
        content: `You: ${inputValue}`,
        isFavorite: false,
        timestamp: new Date(),
      };

      setConversations((prev) => [newConv, ...prev]);
      conversationId = newConv.id;
      setSelectedConversation(conversationId);
    } else {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? { ...conv, content: conv.content + `\n\nYou: ${inputValue}` }
            : conv
        )
      );
    }

    latestConversationId.current = conversationId;
    ws.current.send(
      JSON.stringify({ type: "message", business_idea: inputValue })
    );
    setInputValue("");
  };

  const filteredConversations = conversations.filter((conv) =>
    activeTab === "Favorites"
      ? conv.isFavorite
      : activeTab === "Scheduled"
      ? false
      : true
  );

  const hasConversations = conversations.length > 0;

  return (
    <div className="grid grid-cols-5 gap-2 min-h-screen">
      <div className="w-full h-full">
        <Header createNewTask={createNewTask} />
        <NavigationTab activeTab={activeTab} setActiveTab={setActiveTab} />
        {hasConversations && (
          <SideBarChat
            filteredConversations={filteredConversations}
            selectedConversation={selectedConversation}
            setSelectedConversation={setSelectedConversation}
          />
        )}
      </div>

      <div className="col-span-4 p-4 bg-[#f5f5f5] flex flex-col h-[calc(100vh-32px)]">
        <div className="flex-grow overflow-y-auto">
          {!hasConversations || !selectedConversation ? (
            <WellCome />
          ) : (
            <Conversations
              conversations={conversations}
              selectedConversation={selectedConversation}
              shareConversation={shareConversation}
              toggleFavorite={toggleFavorite}
            />
          )}
        </div>

        <div className="mt-4">
          <InputChat
            hasConversations={hasConversations}
            inputValue={inputValue}
            selectedConversation={selectedConversation}
            sendMessage={sendMessage}
            setInputValue={setInputValue}
            tokenCount={tokenCount}
            ws={ws}
          />
        </div>
      </div>
    </div>
  );
}

export default MainChat;
