import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Mail, Lock, User, X, Loader2 } from "lucide-react";
import type { UserProfile } from "@/src/types";
import { authService } from "@/src/lib/authService";
import { OwlBrandMark } from "./OwlMascot";

interface AuthModalProps {
  open: boolean;
  initialMode: "login" | "signup";
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

const LEVELS: Array<UserProfile["level"]> = ["A1", "A2", "B1", "B2"];

export function AuthModal({ open, initialMode, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState<UserProfile["level"]>("A1");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const profile =
        mode === "signup"
          ? await authService.signUp({ name, email, password, level })
          : await authService.signIn({ email, password });
      onSuccess(profile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const profile = await authService.signInDemo();
      onSuccess(profile);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md rounded-3xl bg-[#FFFDF8] shadow-soft-lg border border-[#0F172A]/8 p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق النافذة"
              className="absolute top-5 left-5 w-9 h-9 rounded-full bg-[#FFF9F0] hover:bg-[#F7EFE2] flex items-center justify-center text-[#475569] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <OwlBrandMark className="w-11 h-11 shrink-0" />
              <div>
                <h2 id="auth-modal-title" className="text-xl font-extrabold text-[#0F172A]">
                  {mode === "login" ? "أهلاً بعودتك" : "ابدأ رحلتك معنا"}
                </h2>
                <p className="text-sm text-[#64748B]">
                  {mode === "login"
                    ? "سجّل دخولك لمتابعة حفظ كلماتك"
                    : "أنشئ حسابك واحفظ مجموعاتك وتقدمك"}
                </p>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#F7EFE2] mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                  mode === "login" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className={`py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                  mode === "signup" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
                }`}
              >
                حساب جديد
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-bold text-[#334155] mb-1.5">
                    الاسم
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="مثال: سارة محمود"
                      className="w-full h-11 pr-10 pl-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-bold text-[#334155] mb-1.5">
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 pr-10 pl-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm text-[#0F172A] font-de placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-bold text-[#334155] mb-1.5">
                  كلمة المرور
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type="password"
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pr-10 pl-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm text-[#0F172A] font-de placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                  />
                </div>
              </div>

              {mode === "signup" && (
                <div>
                  <span className="block text-sm font-bold text-[#334155] mb-1.5">
                    مستواك الحالي في الألمانية
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        className={`py-2 rounded-xl text-sm font-extrabold font-de cursor-pointer transition-colors ${
                          level === lvl
                            ? "bg-[#38BDF8] text-[#0F172A]"
                            : "bg-white border border-[#0F172A]/10 text-[#475569] hover:bg-[#FFF9F0]"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-2xl bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-2xl bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === "login" ? "دخول" : "إنشاء الحساب"}</span>
              </button>
            </form>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#0F172A]/8" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[#FFFDF8] px-3 text-[#64748B]">أو</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full h-11 rounded-2xl bg-[#14B8A6]/12 text-[#0F766E] hover:bg-[#14B8A6]/20 text-sm font-bold transition-colors cursor-pointer"
            >
              الدخول بحساب متعلم تجريبي
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
