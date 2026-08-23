"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AppButton } from "@/components/ui/AppButton";
import { Logo } from "@/components/logo";
import { Loader2, ArrowRight, Eye, EyeOff } from "lucide-react";

function AuthContent() {
  const searchParams = useSearchParams();
  const tab = searchParams?.get("tab");
  const isRegisterTab = tab === "register";
  
  const [selectedMode, setSelectedMode] = useState<"login" | "register" | null>(null);
  const isLogin = selectedMode ? selectedMode === "login" : !isRegisterTab;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const errorParam = searchParams?.get("error");
  const authError =
    errorParam === "OAuthAccountNotLinked"
      ? "An account with this email already exists. Please log in using your password."
      : errorParam && errorParam !== "CredentialsSignin"
        ? "An error occurred during authentication. Please try again."
        : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      if (!isLogin) {
        // Register Flow
        const payload: { email: string; password: string; name?: string } = { email, password };
        if (name && name.trim()) {
          payload.name = name.trim();
        }

        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        
        const data = await res.json();
        
        if (!res.ok) {
          const detailMsg = data.details?.[0]?.message
            ? `${data.details[0].field ? data.details[0].field + ": " : ""}${data.details[0].message}`
            : null;
          throw new Error(data.error || data.message || detailMsg || "Registration failed");
        }
        
        // Registration successful - auto login
        const loginRes = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (loginRes?.error) {
          setSuccess("Account created successfully! Please log in below.");
          setPassword("");
          setSelectedMode("login");
          return;
        }

        window.location.href = "/dashboard";
      } else {
        // Login Flow
        const res = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (res?.error) {
          throw new Error("Invalid email or password");
        }
        
        // Use window.location to force a full reload so session state is updated
        window.location.href = "/dashboard";
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setIsGoogleLoading(true);
    signIn("google", { callbackUrl: "/dashboard" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 relative overflow-hidden font-sans">
      {/* Decorative background glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 dark:bg-primary/10 blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-[440px] relative z-10">
        <div className="mb-8 flex justify-center">
          <Link href="/">
            <Logo variant="auto" size="lg" className="hover:scale-100" />
          </Link>
        </div>

        <div className="glass-panel p-8 rounded-[20px] border border-border shadow-md bg-card flex flex-col relative overflow-hidden">
          <div className="flex bg-secondary p-1 rounded-xl mb-6 border border-border">
            <button
              type="button"
              onClick={() => {
                setSelectedMode("login");
                setError("");
                setSuccess("");
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${isLogin ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedMode("register");
                setError("");
                setSuccess("");
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${!isLogin ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Sign up
            </button>
          </div>

          <h2 className="text-2xl font-bold text-foreground text-center mb-1">
            {isLogin ? "Welcome back" : "Create account"}
          </h2>
          <p className="text-sm text-muted-foreground text-center mb-6">
            {isLogin ? "Sign in to your intelligent workspace" : "Register a free workspace to get started"}
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!isLogin && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-4 py-2.5 rounded-lg border border-input bg-card focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm"
                  required={!isLogin}
                />
              </div>
            )}
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-foreground">Email Address</label>
              <input
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-4 py-2.5 rounded-lg border border-input bg-card focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-foreground">Password</label>
                {isLogin && (
                  <Link href="/forgot-password" className="text-xs text-primary hover:underline font-medium">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 pr-11 rounded-lg border border-input bg-card focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {success && (
              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs">
                {success}
              </div>
            )}

            {(error || authError) && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                {error || authError}
              </div>
            )}

            <AppButton type="submit" disabled={isLoading} className="w-full mt-2 h-11 shadow-sm font-semibold gap-2">
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="w-4.5 h-4.5" />
                </>
              )}
            </AppButton>
          </form>

          <div className="flex items-center my-6">
            <div className="flex-grow border-t border-border"></div>
            <span className="mx-4 text-xs font-medium text-muted-foreground uppercase font-mono">or</span>
            <div className="flex-grow border-t border-border"></div>
          </div>

          <AppButton 
            variant="secondary" 
            onClick={handleGoogleSignIn} 
            disabled={isGoogleLoading}
            className="w-full h-11 font-semibold gap-2.5"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </AppButton>
          
          {/* Test Login for Dev Only */}
          {process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_ENABLE_TEST_LOGIN === "true" && (
            <AppButton 
              variant="ghost" 
              onClick={() => signIn("test-account")}
              className="w-full mt-4 text-xs text-muted-foreground border border-dashed border-border py-2 h-auto"
            >
              [Dev Only] Quick Login (Test User)
            </AppButton>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
      <AuthContent />
    </Suspense>
  );
}
