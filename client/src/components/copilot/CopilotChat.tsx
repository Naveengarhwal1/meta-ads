import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { 
  Send, 
  Sparkles, 
  Loader2,
  MessageSquare,
  Brain,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { format } from 'date-fns';

interface Message {
  id: string;
  type: 'user' | 'assistant' | 'clarification';
  content: string;
  timestamp: Date;
  questions?: ClarificationQuestion[];
  insights?: any;
}

interface ClarificationQuestion {
  id: string;
  question: string;
  type: 'select' | 'date_range' | 'text';
  options?: Array<{ value: string; label: string; description?: string }>;
  context?: string;
}

interface CopilotChatProps {
  adAccountId: string;
}

export function CopilotChat({ adAccountId }: CopilotChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [clarifications, setClarifications] = useState<Record<string, any>>({});
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch suggestions
  const { data: suggestions } = useQuery({
    queryKey: ['/api/copilot/suggestions', adAccountId],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/copilot/suggestions?adAccountId=${adAccountId}`);
      return await response.json();
    },
    enabled: !!adAccountId
  });

  // Ask mutation
  const askMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest('POST', '/api/copilot/ask', { query, adAccountId });
      return await response.json();
    },
    onSuccess: (data) => {
      if (data.type === 'clarification_needed') {
        const newMessage: Message = {
          id: Date.now().toString(),
          type: 'clarification',
          content: 'I need a bit more information to give you the best insights:',
          timestamp: new Date(),
          questions: data.questions
        };
        setMessages(prev => [...prev, newMessage]);
      } else if (data.insights) {
        const newMessage: Message = {
          id: Date.now().toString(),
          type: 'assistant',
          content: data.insights,
          timestamp: new Date(),
          insights: data
        };
        setMessages(prev => [...prev, newMessage]);
      }
    }
  });

  // Clarify mutation
  const clarifyMutation = useMutation({
    mutationFn: async (params: { originalQuery: string; clarifications: Record<string, any> }) => {
      const response = await apiRequest('POST', '/api/copilot/clarify', { ...params, adAccountId });
      return await response.json();
    },
    onSuccess: (data) => {
      if (data.insights) {
        const newMessage: Message = {
          id: Date.now().toString(),
          type: 'assistant',
          content: data.insights,
          timestamp: new Date(),
          insights: data
        };
        setMessages(prev => [...prev, newMessage]);
      }
      setClarifications({});
    }
  });

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    askMutation.mutate(input);
    setInput('');
  };

  const handleClarificationSubmit = () => {
    const lastUserMessage = messages.filter(m => m.type === 'user').pop();
    if (lastUserMessage) {
      clarifyMutation.mutate({
        originalQuery: lastUserMessage.content,
        clarifications
      });
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    inputRef.current?.focus();
  };

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const isLoading = askMutation.isPending || clarifyMutation.isPending;

  return (
    <Card className="flex flex-col h-[600px] w-full">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">AI Copilot</h3>
          </div>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Powered by AI
          </Badge>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="text-center text-muted-foreground py-8">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-sm mb-6">Ask me anything about your ad campaigns!</p>
            </div>
            
            {suggestions && suggestions.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Suggested questions:</p>
                <div className="space-y-2">
                  {suggestions.map((suggestion: string, index: number) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      className="w-full justify-start text-left"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      <TrendingUp className="w-4 h-4 mr-2 shrink-0" />
                      <span className="truncate">{suggestion}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id}>
                {message.type === 'user' && (
                  <div className="flex justify-end">
                    <div className="max-w-[80%] bg-primary text-primary-foreground rounded-lg p-3">
                      <p className="text-sm">{message.content}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {format(message.timestamp, 'HH:mm')}
                      </p>
                    </div>
                  </div>
                )}

                {message.type === 'assistant' && (
                  <div className="flex justify-start">
                    <div className="max-w-[80%] bg-muted rounded-lg p-3">
                      <div className="prose prose-sm max-w-none">
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(message.timestamp, 'HH:mm')}
                      </p>
                    </div>
                  </div>
                )}

                {message.type === 'clarification' && message.questions && (
                  <div className="flex justify-start">
                    <div className="max-w-[80%] bg-muted rounded-lg p-4">
                      <div className="flex items-start gap-2 mb-3">
                        <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5" />
                        <p className="text-sm">{message.content}</p>
                      </div>
                      
                      <div className="space-y-3">
                        {message.questions.map((question) => (
                          <div key={question.id} className="space-y-2">
                            <Label className="text-sm font-medium">
                              {question.question}
                            </Label>
                            
                            {question.type === 'select' && question.options && (
                              <RadioGroup
                                value={clarifications[question.id]}
                                onValueChange={(value) => 
                                  setClarifications(prev => ({ ...prev, [question.id]: value }))
                                }
                              >
                                {question.options.map((option) => (
                                  <div key={option.value} className="flex items-center space-x-2">
                                    <RadioGroupItem value={option.value} id={option.value} />
                                    <Label 
                                      htmlFor={option.value} 
                                      className="text-sm cursor-pointer"
                                    >
                                      {option.label}
                                      {option.description && (
                                        <span className="text-xs text-muted-foreground ml-1">
                                          ({option.description})
                                        </span>
                                      )}
                                    </Label>
                                  </div>
                                ))}
                              </RadioGroup>
                            )}
                            
                            {question.type === 'text' && (
                              <Input
                                value={clarifications[question.id] || ''}
                                onChange={(e) => 
                                  setClarifications(prev => ({ 
                                    ...prev, 
                                    [question.id]: e.target.value 
                                  }))
                                }
                                placeholder="Type your answer..."
                                className="text-sm"
                              />
                            )}
                            
                            {question.context && (
                              <p className="text-xs text-muted-foreground">
                                {question.context}
                              </p>
                            )}
                          </div>
                        ))}
                        
                        <Button
                          size="sm"
                          onClick={handleClarificationSubmit}
                          disabled={isLoading || Object.keys(clarifications).length === 0}
                          className="mt-3"
                        >
                          Submit Answers
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <p className="text-sm text-muted-foreground">Thinking...</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      <Separator />

      {/* Input */}
      <div className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your campaigns, creatives, or performance..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
      </div>
    </Card>
  );
}