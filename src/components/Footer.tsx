import { Code2, Linkedin } from "lucide-react";
import type { PageRoute } from "@/src/types";
import { OwlBrandMark } from "./OwlMascot";

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

const FOOTER_LINKS: Array<{ id: PageRoute; label: string }> = [
  { id: "landing", label: "الرئيسية" },
  { id: "dashboard", label: "لوحة التحكم" },
  { id: "upload", label: "رفع PDF" },
  { id: "flashcards", label: "البطاقات" },
  { id: "quiz", label: "الاختبار" },
  { id: "collections", label: "المجموعات" },
];

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-[#0F172A]/8 bg-[#FFFDF8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Top Row: Brand & Navigation */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigate("landing")}
            className="flex items-center gap-3 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] rounded-xl"
          >
            <OwlBrandMark className="w-10 h-10 shrink-0 transition-transform duration-200 group-hover:scale-105" />
            <div className="text-right">
              <p
                dir="ltr"
                lang="de"
                className="font-de text-lg font-extrabold text-[#0F172A] leading-tight text-right"
              >
                Hallo Karte
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                اتعلم الألماني بطريقة ممتعة
              </p>
            </div>
          </button>

          <nav
            aria-label="روابط التذييل"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
          >
            {FOOTER_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className="text-sm font-semibold text-[#475569] hover:text-[#0F766E] transition-colors cursor-pointer whitespace-nowrap"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom Row: Copyright, Developer Signature & Contact */}
        <div className="pt-6 border-t border-[#0F172A]/6 flex flex-col lg:flex-row items-center justify-between gap-3 text-center lg:text-right">
          <p className="text-xs sm:text-sm font-semibold text-[#475569]">
            © <span className="font-de tabular-nums">2026</span>{" "}
            <span dir="ltr" lang="de" className="font-de font-extrabold text-[#0F172A]">
              Hallo Karte
            </span>
            . جميع الحقوق محفوظة.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-xs sm:text-sm text-[#475569]">
            <p className="inline-flex items-center gap-1.5 flex-wrap justify-center">
              <Code2 className="w-4 h-4 text-[#14B8A6] shrink-0" aria-hidden="true" />
              <span>تم التصميم والتطوير بواسطة:</span>
              <span
                dir="ltr"
                className="font-de font-extrabold text-[#0F172A] tracking-wide"
              >
                Montaser Gad
              </span>
            </p>

            <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>

            <a
              href="https://wa.me/201039693825"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="inline-flex items-center gap-1.5 font-de font-bold text-[#0284C7] hover:text-[#0F766E] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.82 14.2c-.24.68-1.42 1.31-1.95 1.39-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.2-1.17-1.56-1.17-2.97 0-1.41.74-2.1 1-2.39.26-.29.57-.36.76-.36h.55c.18 0 .41-.07.64.49.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
              </svg>
              <span>WhatsApp</span>
            </a>

            <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>

            <a
              href="https://www.linkedin.com/in/montaser-gad"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="inline-flex items-center gap-1.5 font-de font-bold text-[#0284C7] hover:text-[#0F766E] transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
