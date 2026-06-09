import React, { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("owner@ledgerly.com");
  const [password, setPassword] = useState("password");
  const { login } = useAuth();
  const { toast } = useToast();
  const loginMutation = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // For demo purposes we mock the response to succeed if it's the demo credentials
    if (email === "owner@ledgerly.com" && password === "password") {
      login("mock_token_123", { id: 1, name: "Admin Owner", email, role: "owner" });
      toast({
        title: "Welcome back",
        description: "Successfully authenticated to Ledgerly terminal.",
      });
      return;
    }

    loginMutation.mutate({ data: { email, password } }, {
      onSuccess: (data) => {
        login(data.token, data.user);
        toast({
          title: "Welcome back",
          description: "Successfully authenticated to Ledgerly terminal.",
        });
      },
      onError: () => {
        toast({
          title: "Authentication failed",
          description: "Invalid credentials. Try owner@ledgerly.com / password",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-md z-10">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center font-bold text-2xl text-white shadow-[0_0_30px_rgba(79,70,229,0.5)] mb-4">
            L
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Ledgerly</h1>
          <p className="text-muted-foreground mt-2">Financial Control Terminal</p>
        </div>
        
        <Card className="glass-card border-white/10 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-xl">System Access</CardTitle>
            <CardDescription>Authenticate to access the financial terminal.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Operator ID (Email)</Label>
                <Input 
                  id="email" 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-black/20 border-white/10 focus-visible:ring-primary font-mono"
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Passcode</Label>
                  <a href="#" className="text-xs text-primary hover:underline">Reset</a>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-black/20 border-white/10 focus-visible:ring-primary font-mono tracking-widest"
                  required
                />
              </div>
              <Button 
                type="submit" 
                className="w-full font-bold tracking-wide" 
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                INITIALIZE SESSION
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-white/5 pt-4">
            <p className="text-xs text-muted-foreground font-mono">
              Secure AES-256 Connection
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
