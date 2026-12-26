import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Layers,
  Target,
  User as UserIcon,
} from "lucide-react";
import type { PageRoute, UserProfile } from "@/src/types";
import { OwlBrandMark } from "./OwlMascot";

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  user: UserProfile | null;
  onOpenAuth: (mode: "login" | "signup") => void;
  onSignOut: () => void;
  onUpdateGoal: (goal: number) => void;
}

const NAV_ITEMS: Array<{ id: PageRoute; label: string }> = [
  { id: "landing", label: "الرئيسية" },
  { id: "dashboard", label: "لوحة التحكم" },
  { id: "upload", label: "رفع PDF" },
  { id: "flashcards", label: "البطاقات" },
  { id: "quiz", label: "الاختبار" },
  { id: "collections", label: "المجموعات" },
];

const AVATAR_BG: Record<UserProfile["avatarColor"], string> = {
  sky: "bg-[#38BDF8] text-[#0F172A]",
  teal: "bg-[#14B8A6] text-white",
  coral: "bg-[#FB7185] text-white",
  yellow: "bg-[#FACC15] text-[#0F172A]",
};

export function Navbar({
  currentPage,
  onNavigate,
  user,
  onOpenAuth,
  onSignOut,
  onUpdateGoal,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMenuOpen(false);
    setProfileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFF9F0]/90 backdrop-blur-md border-b border-[#0F172A]/8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark & wordmark */}
        <button
          type="button"
          onClick={() => handleNav("landing")}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] rounded-xl"
        >
          <OwlBrandMark className="w-10 h-10 shrink-0" />
          <span
            dir="ltr"
            lang="de"
            className="font-de text-xl font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            Hallo Karte
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-2 text-[15px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] rounded-md ${
                  active ? "text-[#0F172A]" : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-bar"
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-[#14B8A6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action or profile dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 pl-2.5 pr-1.5 py-1.5 rounded-full bg-white shadow-soft hover:shadow-card-hover transition-shadow cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${AVATAR_BG[user.avatarColor]}`}
                >
                  {user.name.slice(0, 1)}
                </span>
                <span className="hidden sm:inline text-sm font-bold text-[#0F172A] max-w-[110px] truncate">
                  {user.name}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] transition-transform duration-150 ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    role="menu"
                    className="absolute left-0 mt-2.5 w-64 rounded-2xl bg-white shadow-soft-lg border border-[#0F172A]/8 p-2 z-50"
                  >
                    <div className="px-3 py-2.5 border-b border-[#0F172A]/6">
                      <p className="text-sm font-bold text-[#0F172A] truncate">{user.name}</p>
                      <p className="text-xs text-[#64748B] truncate font-de mt-0.5" dir="ltr">
                        {user.email}
                      </p>
                      <p className="text-xs text-[#475569] mt-1.5 tabular-nums">
                        المستوى {user.level} · سلسلة {user.streakDays} أيام
                      </p>
                    </div>

                    <div className="py-2 px-3 border-b border-[#0F172A]/6">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569] mb-2">
                        <Target className="w-3.5 h-3.5 text-[#14B8A6]" />
                        <span>الهدف اليومي (كلمات)</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[5, 10, 20].map((goal) => (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => onUpdateGoal(goal)}
                            className={`py-1.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                              user.dailyGoal === goal
                                ? "bg-[#0F172A] text-white"
                                : "bg-[#FFF9F0] text-[#475569] hover:bg-[#F7EFE2]"
                            }`}
                          >
                            {goal}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleNav("dashboard")}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#334155] hover:bg-[#FFF9F0] cursor-pointer transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#0284C7]" />
                        <span>لوحة التحكم</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleNav("collections")}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#334155] hover:bg-[#FFF9F0] cursor-pointer transition-colors"
                      >
                        <Layers className="w-4 h-4 text-[#14B8A6]" />
                        <span>مجموعاتي</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          onSignOut();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#E11D48] hover:bg-[#FEF2F2] cursor-pointer transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>تسجيل الخروج</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
            >
              <UserIcon className="w-4 h-4" />
              <span>تسجيل الدخول</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={menuOpen}
            className="md:hidden w-11 h-11 rounded-2xl bg-white shadow-soft flex items-center justify-center text-[#0F172A] cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden bg-[#FFFDF8] border-b border-[#0F172A]/8"
          >
            <div className="px-4 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full text-right px-4 py-3 rounded-2xl text-[15px] font-bold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#14B8A6]/12 text-[#0F766E]"
                        : "text-[#334155] hover:bg-[#FFF9F0]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAuth("login");
                  }}
                  className="w-full mt-2 px-4 py-3 rounded-2xl bg-[#0F172A] text-white text-[15px] font-bold cursor-pointer"
                >
                  تسجيل الدخول / حساب جديد
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
