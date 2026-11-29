// src/screens/LoginScreen.tsx
import React, { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  MessageCircle,
  Heart,
  Star,
  Zap,
  GraduationCap,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { validatePassword } from "../../utils/passwordUtils";
import PasswordStrengthIndicator from "../shared/PasswordStrengthIndicator";
import { TrimInput } from "../shared/TrimInput";

import { useLocation, useNavigate } from "react-router-dom";
import { CodeSignIn } from "./CodeSignIn";
import type { CodeSignInData } from "../../contexts/AuthContext";
export function LoginScreen() {
  const { login, signup, socialLogin, forgotPassword, actionLoading } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [useCode, setUseCode] = useState(false);
  const navigateTo = useNavigate();
  const fromPath = (useLocation().state as { from?: { pathname?: string } } | null)?.from?.pathname;

  // After a code sign-in: the optional password step, then onboarding or the app.
  const afterCodeSignIn = (data: CodeSignInData) => {
    // A link that sent them here (an event, My Events) comes first; then onboarding or the app.
    const next = fromPath?.startsWith("/events")
      ? fromPath
      : !data.user.has_completed_onboarding
      ? "/onboarding"
      : data.user.role === "admin" || data.user.role === "super_admin"
        ? "/admin"
        : "/dashboard";
    if (data.user.has_password) navigateTo(next, { replace: true });
    else navigateTo("/set-password", { replace: true, state: { next } });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!isLogin) {
      const pwError = validatePassword(password);
      if (pwError) {
        setError(pwError);
        return;
      }
      // Terms were enforced ONLY by disabling the submit button, which a programmatic submit walks
      // straight past. Guard the handler too, so consent is a precondition of signing up rather
      // than a property of one button's disabled state.
      if (!termsAccepted) {
        setError("Please accept the Terms of Service to continue");
        return;
      }
    }

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(email, password, termsAccepted);
      }
    } catch {
      // Errors are already handled + toasted inside AuthContext
    }
  };

  const handleSocialLogin = async (provider: "google" | "facebook") => {
    try {
      await socialLogin(provider);
    } catch {
      // Handled in context
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setError("Please enter your email");
      return;
    }

    try {
      await forgotPassword(resetEmail);
    } catch {
      // Handled in context
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col-reverse lg:flex-row lg:grid lg:grid-cols-2 gap-6 lg:gap-12 items-center min-h-screen">
          {/* Left Side - Branding & Features */}
          <div className="space-y-8">
            <div className="text-center lg:text-left">
              {/* The brand lockup lives in PublicHeader now — repeating it here put the logo and
                  wordmark on screen twice, a few hundred pixels apart. */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold text-gray-900 mb-4 sm:mb-6 leading-tight">
                A safe space for
                <span className="block bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 bg-clip-text text-transparent">
                  every conversation.
                </span>
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-gray-600 leading-relaxed max-w-2xl">
                Talk honestly about the things that matter — life, identity,
                wellbeing, relationships, money, work — with people who get it.
                Anonymous by default. Open to everyone, everywhere.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/50 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Shield className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Complete Anonymity
                </h3>
                <p className="text-gray-600">
                  Share experiences and seek advice without revealing your
                  identity.
                </p>
              </div>

              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/50 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <MessageCircle className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Safe Discussions
                </h3>
                <p className="text-gray-600">
                  Join topic and community forums — and your company's private
                  space, if you choose to add one.
                </p>
              </div>

              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/50 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Heart className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Mentorship Matching
                </h3>
                <p className="text-gray-600">
                  Get matched with people who've walked your road — in life,
                  community, or career.
                </p>
              </div>

              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/50 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-12 h-12 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Zap className="w-6 h-6 text-yellow-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Temporary Nooks
                </h3>
                <p className="text-gray-600">
                  Create 24-hour disappearing rooms for sensitive topics.
                </p>
              </div>

              <div className="sm:col-span-2 bg-white/80 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/50 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-12 h-12 bg-gradient-to-br from-pink-100 to-purple-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-6 h-6 text-pink-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  For Students
                </h3>
                <p className="text-gray-600">
                  Exams, money, identity, what comes next — talk it through with
                  students everywhere, without your campus knowing it's you.
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl p-4 sm:p-6 border border-purple-200">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex -space-x-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full border-2 border-white flex items-center justify-center text-white font-bold">
                    A
                  </div>
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-400 rounded-full border-2 border-white flex items-center justify-center text-white font-bold">
                    B
                  </div>
                  <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-400 rounded-full border-2 border-white flex items-center justify-center text-white font-bold">
                    C
                  </div>
                  <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-400 rounded-full border-2 border-white flex items-center justify-center text-white font-bold">
                    +
                  </div>
                </div>
                <div>
                  <p className="text-lg font-bold text-gray-900">
                    Real conversations. No real names.
                  </p>
                  <p className="text-gray-600">
                    Anonymous by default, open to everyone
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-5 h-5 text-yellow-400 fill-current"
                  />
                ))}
                <span className="ml-2 text-gray-600 font-medium">
                  Built for people everywhere.
                </span>
              </div>
            </div>
          </div>

          {/* Right Side - Auth Form */}
          <div className="flex items-center justify-center">
            <div className="w-full max-w-md">
              <div className="bg-white/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-white/50 p-5 sm:p-8">
                {/* Forgot Password Form */}
                {showForgotPassword ? (
                  <>
                    <div className="text-center mb-8">
                      <button
                        onClick={() => {
                          setShowForgotPassword(false);
                          setResetEmail("");
                          setError("");
                          setMessage("");
                        }}
                        className="text-gray-600 hover:text-gray-700 font-medium transition-colors flex items-center gap-2 mb-6 mx-auto"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Login
                      </button>
                      <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                        Reset Password
                      </h2>
                      <p className="text-gray-600">
                        We'll send you a verification code
                      </p>
                    </div>

                    {message && (
                      <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-green-700">{message}</p>
                      </div>
                    )}

                    {error && (
                      <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-700">{error}</p>
                      </div>
                    )}

                    <form onSubmit={handleForgotPassword} className="space-y-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <TrimInput
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            onTrim={(v) => setResetEmail(v)}
                            className="w-full pl-10 sm:pl-12 pr-4 py-3.5 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all bg-gray-50 focus:bg-white text-base"
                            placeholder="your.email@company.com"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="w-full py-3.5 sm:py-3 px-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white rounded-xl font-bold hover:from-purple-700 hover:via-indigo-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-2 min-h-[48px]"
                      >
                        {actionLoading ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          "Send Reset Code"
                        )}
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <div className="text-center mb-8">
                      <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                        {isLogin ? "Welcome Back" : "Join the Community"}
                      </h2>
                      <p className="text-gray-600">
                        {isLogin
                          ? "Sign in to your anonymous account"
                          : "Create your anonymous identity"}
                      </p>
                    </div>

                    {error && (
                      <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-700">{error}</p>
                      </div>
                    )}

                    {useCode ? (
                      <div className="space-y-4">
                        <CodeSignIn existingOnly onSignedIn={afterCodeSignIn} />
                        <button type="button" onClick={() => setUseCode(false)} className="w-full text-sm text-gray-600 underline min-h-[44px]">
                          Use a password instead
                        </button>
                      </div>
                    ) : (
                    <>
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <TrimInput
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onTrim={(v) => setEmail(v)}
                            className="w-full pl-10 sm:pl-12 pr-4 py-3.5 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all bg-gray-50 focus:bg-white text-base"
                            placeholder="your.email@company.com"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-10 sm:pl-12 pr-12 py-3.5 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all bg-gray-50 focus:bg-white text-base"
                            placeholder="Enter your password"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPassword ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                        {!isLogin && <PasswordStrengthIndicator password={password} />}
                      </div>

                      {!isLogin && (
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Confirm Password
                          </label>
                          <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                              type={showConfirmPassword ? "text" : "password"}
                              value={confirmPassword}
                              onChange={(e) =>
                                setConfirmPassword(e.target.value)
                              }
                              className="w-full pl-10 sm:pl-12 pr-12 py-3.5 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all bg-gray-50 focus:bg-white text-base"
                              placeholder="Confirm your password"
                              required
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                              }
                              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="w-5 h-5" />
                              ) : (
                                <Eye className="w-5 h-5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {isLogin && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setShowForgotPassword(true)}
                            className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors"
                          >
                            Forgot password?
                          </button>
                        </div>
                      )}

                      {/* EULA Checkbox (Sign Up only) */}
                      {!isLogin && (
                        <label className="flex items-start gap-3 mb-4 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={termsAccepted}
                            onChange={(e) => setTermsAccepted(e.target.checked)}
                            className="mt-0.5 w-4 h-4 rounded border-purple-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                          />
                          <span className="text-sm text-gray-600 leading-snug">
                            I agree to the{" "}
                            <a href="/terms" target="_blank" className="text-purple-600 font-semibold hover:underline">
                              Terms of Service
                            </a>
                            {" "}and{" "}
                            <a href="/privacy" target="_blank" className="text-purple-600 font-semibold hover:underline">
                              Privacy Policy
                            </a>
                          </span>
                        </label>
                      )}

                      <button
                        type="submit"
                        disabled={actionLoading || (!isLogin && !termsAccepted)}
                        className="w-full py-3.5 sm:py-3 px-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white rounded-xl font-bold hover:from-purple-700 hover:via-indigo-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2 min-h-[48px]"
                      >
                        {actionLoading ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Please wait...
                          </>
                        ) : isLogin ? (
                          "Sign In"
                        ) : (
                          "Create Account"
                        )}
                      </button>
                    </form>
                    {isLogin && (
                      <button type="button" onClick={() => setUseCode(true)} className="mt-4 w-full px-4 py-3 rounded-xl border-2 border-purple-200 text-purple-700 font-semibold hover:bg-purple-50 min-h-[48px]">
                        Email me a code instead
                      </button>
                    )}
                    </>
                    )}

                    <div className="mt-6">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-300"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="px-4 bg-white text-gray-500 font-medium">
                            Or continue with
                          </span>
                        </div>
                      </div>

                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={() => handleSocialLogin("google")}
                          disabled={actionLoading}
                          className="w-full flex items-center justify-center gap-3 px-4 py-3.5 sm:py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all disabled:opacity-50 min-h-[48px]"
                        >
                          <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path
                              fill="#4285F4"
                              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            />
                          </svg>
                          <span className="text-sm font-semibold text-gray-700">
                            Google
                          </span>
                        </button>

                        {/* Facebook login commented out — pending OAuth setup
                        <button
                          type="button"
                          onClick={() => handleSocialLogin("facebook")}
                          disabled={actionLoading}
                          className="w-full flex items-center justify-center gap-3 px-4 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all disabled:opacity-50"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="#1877F2"
                            viewBox="0 0 24 24"
                          >
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                          </svg>
                          <span className="text-sm font-semibold text-gray-700">
                            Facebook
                          </span>
                        </button>
                        */}
                      </div>
                    </div>

                    <div className="mt-6 text-center">
                      <button
                        onClick={() => {
                          setIsLogin(!isLogin);
                          setError("");
                          setMessage("");
                          setPassword("");
                          setConfirmPassword("");
                          setTermsAccepted(false);
                        }}
                        className="text-purple-600 hover:text-purple-700 font-medium transition-colors"
                      >
                        {isLogin
                          ? "Don't have an account? Sign up"
                          : "Already have an account? Sign in"}
                      </button>
                    </div>
                  </>
                )}

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-500 justify-center">
                    <Shield className="w-4 h-4" />
                    <span>Your identity remains completely anonymous</span>
                  </div>
                  <div className="flex items-center justify-center gap-3 mt-3 text-xs text-gray-400">
                    <a href="/terms" className="hover:text-purple-600 transition-colors">Terms of Service</a>
                    <span>|</span>
                    <a href="/privacy" className="hover:text-purple-600 transition-colors">Privacy Policy</a>
                    <span>|</span>
                    <a href="/faq" className="hover:text-purple-600 transition-colors">FAQ</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
