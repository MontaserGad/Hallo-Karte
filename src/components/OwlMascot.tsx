import { motion } from "framer-motion";

interface OwlMascotProps {
  mood?: "happy" | "waving" | "studying" | "celebrating";
  className?: string;
}

export const OFFICIAL_LOGO_PATH = "/assets/aistudio/Hallo_Karte_Logo_986cf7e6.png";

export function OwlBrandMark({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <img
      src={OFFICIAL_LOGO_PATH}
      alt="شعار Hallo Karte"
      referrerPolicy="no-referrer"
      className={`${className} rounded-[22%] object-cover shadow-soft bg-[#FFF9F0] select-none`}
    />
  );
}

export function OwlMascot({ mood = "happy", className = "w-64 h-64" }: OwlMascotProps) {
  const isCelebrating = mood === "celebrating";
  const isWaving = mood === "waving";
  const isStudying = mood === "studying";

  return (
    <motion.svg
      viewBox="0 0 280 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="بومة هالو كارت اللطيفة ترتدي نظارة وقبعة تخرج"
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Soft warm backdrop halo */}
      <circle cx="140" cy="150" r="102" fill="#38BDF8" fillOpacity="0.14" />
      <circle cx="140" cy="154" r="78" fill="#FACC15" fillOpacity="0.14" />

      {/* Soft ground shadow */}
      <ellipse cx="140" cy="248" rx="68" ry="12" fill="#0F172A" fillOpacity="0.08" />

      {/* Feet */}
      <g>
        <ellipse cx="114" cy="240" rx="14" ry="8" fill="#FACC15" />
        <ellipse cx="166" cy="240" rx="14" ry="8" fill="#FACC15" />
        <circle cx="106" cy="243" r="4.5" fill="#FACC15" />
        <circle cx="114" cy="245" r="4.5" fill="#FACC15" />
        <circle cx="122" cy="243" r="4.5" fill="#FACC15" />
        <circle cx="158" cy="243" r="4.5" fill="#FACC15" />
        <circle cx="166" cy="245" r="4.5" fill="#FACC15" />
        <circle cx="174" cy="243" r="4.5" fill="#FACC15" />
      </g>

      {/* Left Wing */}
      <motion.path
        d="M72 146C46 154 38 182 52 206C62 222 76 218 82 204L86 156L72 146Z"
        fill="#0F766E"
        animate={
          isCelebrating
            ? { rotate: [0, -24, 0], y: [0, -14, 0] }
            : isWaving
              ? { rotate: [0, -18, 2, -18, 0] }
              : { rotate: [0, -4, 0] }
        }
        transition={{ repeat: Infinity, duration: isCelebrating ? 1.4 : 3.2, ease: "easeInOut" }}
        style={{ transformOrigin: "82px 158px" }}
      />

      {/* Right Wing */}
      <motion.path
        d="M208 146C234 154 242 182 228 206C218 222 204 218 198 204L194 156L208 146Z"
        fill="#0F766E"
        animate={
          isCelebrating
            ? { rotate: [0, 24, 0], y: [0, -14, 0] }
            : { rotate: [0, 4, 0] }
        }
        transition={{ repeat: Infinity, duration: isCelebrating ? 1.4 : 3.2, ease: "easeInOut" }}
        style={{ transformOrigin: "198px 158px" }}
      />

      {/* Main Owl Body */}
      <rect x="68" y="88" width="144" height="154" rx="70" fill="#14B8A6" />

      {/* Cute ear tufts */}
      <path d="M84 102L74 74L108 90Z" fill="#0F766E" />
      <path d="M196 102L206 74L172 90Z" fill="#0F766E" />

      {/* Cream belly patch */}
      <ellipse cx="140" cy="186" rx="48" ry="44" fill="#FFF9F0" />
      {/* Gentle feather scallops */}
      <path d="M118 176C122 182 128 182 132 176" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.45" />
      <path d="M148 176C152 182 158 182 162 176" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.45" />
      <path d="M133 192C137 198 143 198 147 192" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.45" />

      {/* Rosy cheeks */}
      <ellipse cx="96" cy="154" rx="10" ry="6" fill="#FB7185" fillOpacity="0.42" />
      <ellipse cx="184" cy="154" rx="10" ry="6" fill="#FB7185" fillOpacity="0.42" />

      {/* Face plate around eyes */}
      <circle cx="112" cy="134" r="28" fill="#FFFDF8" />
      <circle cx="168" cy="134" r="28" fill="#FFFDF8" />

      {/* Round pupils */}
      <motion.g
        animate={isStudying ? { y: [0, 3, 0] } : { y: 0 }}
        transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
      >
        <circle cx="115" cy="134" r="11" fill="#0F172A" />
        <circle cx="165" cy="134" r="11" fill="#0F172A" />
        <circle cx="119" cy="129" r="3.8" fill="#FFFFFF" />
        <circle cx="169" cy="129" r="3.8" fill="#FFFFFF" />
        <circle cx="111" cy="138" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
        <circle cx="161" cy="138" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
      </motion.g>

      {/* Stylish Navy Glasses */}
      <circle cx="112" cy="134" r="24" stroke="#0F172A" strokeWidth="6" fill="#38BDF8" fillOpacity="0.08" />
      <circle cx="168" cy="134" r="24" stroke="#0F172A" strokeWidth="6" fill="#38BDF8" fillOpacity="0.08" />
      <path d="M136 134C138.5 130 141.5 130 144 134" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
      <line x1="88" y1="130" x2="73" y2="124" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
      <line x1="192" y1="130" x2="207" y2="124" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />

      {/* Beak */}
      <path
        d="M128 151C128 148 152 148 152 151L143.5 167C142 170 138 170 136.5 167L128 151Z"
        fill="#FACC15"
        stroke="#CA8A04"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Studying Mini Flashcard held by owl */}
      {isStudying && (
        <g transform="translate(104, 194) rotate(-6)">
          <rect width="74" height="44" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
          <rect x="10" y="11" width="32" height="5" rx="2.5" fill="#38BDF8" />
          <rect x="10" y="22" width="52" height="4" rx="2" fill="#CBD5E1" />
          <rect x="10" y="30" width="38" height="4" rx="2" fill="#14B8A6" />
        </g>
      )}

      {/* Graduation Cap */}
      <g>
        <rect x="98" y="68" width="84" height="24" rx="10" fill="#1E293B" />
        <polygon points="140,26 226,56 140,86 54,56" fill="#0F172A" />
        <polygon points="140,32 212,56 140,80 68,56" fill="#1E293B" fillOpacity="0.45" />
        <circle cx="140" cy="56" r="6" fill="#FACC15" />
        {/* Tassel */}
        <motion.g
          animate={{ rotate: [0, 6, -4, 0] }}
          transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
          style={{ transformOrigin: "212px 58px" }}
        >
          <path d="M140 56L212 58V94" stroke="#FACC15" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="205" y="92" width="14" height="18" rx="6" fill="#FACC15" />
          <line x1="209" y1="104" x2="209" y2="112" stroke="#CA8A04" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="215" y1="104" x2="215" y2="112" stroke="#CA8A04" strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>
      </g>

      {/* Celebrating Confetti Stars */}
      {isCelebrating && (
        <g>
          <circle cx="48" cy="76" r="7" fill="#FB7185" />
          <circle cx="236" cy="116" r="6" fill="#38BDF8" />
          <rect x="34" y="128" width="12" height="12" rx="3" transform="rotate(20 34 128)" fill="#FACC15" />
          <rect x="228" y="64" width="11" height="11" rx="3" transform="rotate(-18 228 64)" fill="#14B8A6" />
        </g>
      )}
    </motion.svg>
  );
}
