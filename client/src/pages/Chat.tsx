import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  ChatMessage,
  chatResponse,
} from "@/utils";
import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BreadCrumb } from "@/components";
import useTokenAmount from "@/hooks/useToken";

const Chat = () => {
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");

  const { isPending, data: tokenAmount } = useTokenAmount();
  const isTokenThere = tokenAmount ?? 0;
  const isTokenEnough = isTokenThere >= 300;

  const result = useMutation({
    mutationFn: (query: ChatMessage) => chatResponse([...messages, query]),
    onSuccess: ({ content, role, tokenAmount }) => {
      setMessages((prev) => [...prev, { content, role }]);
      queryClient.invalidateQueries({ queryKey: ["token"] });
      toast({
        description: `your current token amount is ${tokenAmount}`,
      });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ["token"] });
      toast({
        description: "chat request failed. Check your token balance and try again.",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!text.trim()) {
      toast({ description: "please enter a value" });
      return;
    }
    const query: ChatMessage = {
      role: "user",
      content: text.trim(),
    };
    result.mutate(query);
    setMessages((prev) => [...prev, query]);
    setText("");
  };

  return (
    <>
      <BreadCrumb currentPage="chat" />
      <main className="min-h-[calc(100vh-15rem)] grid grid-rows-[1fr,auto] ">
        <div className="h-[calc(100vh-19rem)] overflow-y-auto scroll-bar-chat">
          {messages.map((message, i) => {
            const { content, role } = message;
            const classes =
              role === "user"
                ? "flex flex-col items-end p-4"
                : "py-4 flex-col   max-w-2xl leading-6";
            return (
              <article key={i} className={classes}>
                <span className="block uppercase mb-4 text-primary">
                  {role}
                </span>
                <p>{content}</p>
              </article>
            );
          })}
        </div>
        <form onSubmit={handleSubmit}>
          {!isTokenEnough && (
            <small className="block text-red-500 mb-2">
              You don't have enough token!
            </small>
          )}
          <div className="flex items-center">
            <Input
              type="text"
              name="chatMessage"
              placeholder="Enter your message..."
              className="h-12 rounded-none"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={result.isPending}
            />
            <Button
              className="h-12 border-0 rounded-none"
              disabled={isPending || result.isPending || !isTokenEnough}
            >
              Ask
            </Button>
          </div>
        </form>
      </main>
    </>
  );
};
export default Chat;
