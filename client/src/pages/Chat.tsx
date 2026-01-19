import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { type ChatMessage } from "@shared/schema";
import { Send, Bot, User, Trash2 } from "lucide-react";

export default function Chat() {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: messages = [], isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat"],
  });

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await apiRequest("POST", "/api/chat", { message });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat"] });
    },
  });

  const clearMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/chat");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/chat"], []);
    },
  });

  useEffect(() => {
    // Correctly accessing the viewport element of ScrollArea for scrolling
    const scrollContainer = scrollRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (scrollContainer) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || chatMutation.isPending) return;
    chatMutation.mutate(input);
    setInput("");
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold tracking-tight">AI Study Coach</h1>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => clearMutation.mutate()}
          disabled={messages.length === 0}
        >
          <Trash2 className="w-5 h-5 text-muted-foreground" />
        </Button>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden rounded-2xl border-muted/40 shadow-sm">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.length === 0 && !isLoading && (
              <div className="text-center py-12 text-muted-foreground">
                <Bot className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>Hello! I'm your AI Study Coach. Ask me anything about your assignments, schedule, or for study tips!</p>
              </div>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${
                  m.role === "assistant" ? "flex-row" : "flex-row-reverse"
                }`}
              >
                <div className={`mt-1 h-8 w-8 rounded-full flex items-center justify-center ${
                  m.role === "assistant" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}>
                  {m.role === "assistant" ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                  m.role === "assistant" 
                    ? "bg-muted/50 text-foreground" 
                    : "bg-primary text-primary-foreground"
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="flex gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center animate-pulse">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="bg-muted/50 text-foreground max-w-[80%] rounded-2xl px-4 py-2 text-sm animate-pulse">
                  Thinking...
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <CardContent className="p-4 border-t bg-background/50 backdrop-blur-sm">
          <div className="flex gap-2">
            <Input
              placeholder="Ask about your homework, tests, or study habits..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              className="rounded-xl h-12"
            />
            <Button 
              size="icon" 
              onClick={handleSend} 
              disabled={!input.trim() || chatMutation.isPending}
              className="h-12 w-12 rounded-xl"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
