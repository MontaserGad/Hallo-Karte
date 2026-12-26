import type { UserProfile } from "@/src/types";

/**
 * Supabase-ready authentication adapter.
 * Swap the localStorage calls below with `supabase.auth.signInWithPassword`,
 * `supabase.auth.signUp`, and `supabase.auth.signOut` when connecting a live Supabase project.
 */
const AUTH_STORAGE_KEY = "hallo_karte_user_v1";
const USERS_STORAGE_KEY = "hallo_karte_accounts_v1";

interface StoredAccount {
  profile: UserProfile;
  passwordHash: string;
}

const AVATAR_COLORS: Array<UserProfile["avatarColor"]> = ["sky", "teal", "coral", "yellow"];

function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota errors
  }
}

export const authService = {
  getCurrentUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  },

  async signUp(params: {
    name: string;
    email: string;
    password: string;
    level: UserProfile["level"];
  }): Promise<UserProfile> {
    await new Promise((resolve) => setTimeout(resolve, 260));
    const email = params.email.trim().toLowerCase();
    const name = params.name.trim();
    if (!name || name.length < 2) {
      throw new Error("يرجى إدخال اسم لا يقل عن حرفين.");
    }
    if (!email.includes("@")) {
      throw new Error("يرجى إدخال بريد إلكتروني صحيح.");
    }
    if (params.password.length < 6) {
      throw new Error("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
    }

    const accounts = readAccounts();
    if (accounts.some((acc) => acc.profile.email === email)) {
      throw new Error("هذا البريد الإلكتروني مسجّل بالفعل. جرّب تسجيل الدخول.");
    }

    const profile: UserProfile = {
      id: `hk_${Date.now()}`,
      name,
      email,
      level: params.level,
      avatarColor: AVATAR_COLORS[accounts.length % AVATAR_COLORS.length],
      dailyGoal: 10,
      streakDays: 1,
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    accounts.push({
      profile,
      passwordHash: simpleHash(params.password),
    });
    writeAccounts(accounts);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
    return profile;
  },

  async signIn(params: { email: string; password: string }): Promise<UserProfile> {
    await new Promise((resolve) => setTimeout(resolve, 240));
    const email = params.email.trim().toLowerCase();
    if (!email.includes("@")) {
      throw new Error("يرجى إدخال بريد إلكتروني صحيح.");
    }
    if (!params.password) {
      throw new Error("يرجى إدخال كلمة المرور.");
    }

    const accounts = readAccounts();
    const match = accounts.find((acc) => acc.profile.email === email);
    if (match) {
      if (match.passwordHash !== simpleHash(params.password)) {
        throw new Error("كلمة المرور غير صحيحة. حاول مرة أخرى.");
      }
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(match.profile));
      return match.profile;
    }

    throw new Error("لم نعثر على حساب بهذا البريد الإلكتروني. يمكنك إنشاء حساب جديد.");
  },

  async signInDemo(): Promise<UserProfile> {
    await new Promise((resolve) => setTimeout(resolve, 180));
    const demoProfile: UserProfile = {
      id: "hk_demo_learner",
      name: "أحمد سامي",
      email: "learner@hallokarte.app",
      level: "A1",
      avatarColor: "teal",
      dailyGoal: 10,
      streakDays: 5,
      joinedAt: "2026-11-12",
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(demoProfile));
    return demoProfile;
  },

  updateProfile(patch: Partial<UserProfile>): UserProfile | null {
    const current = authService.getCurrentUser();
    if (!current) return null;
    const next = { ...current, ...patch };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
    const accounts = readAccounts();
    const idx = accounts.findIndex((a) => a.profile.id === current.id);
    if (idx !== -1) {
      accounts[idx] = { ...accounts[idx], profile: next };
      writeAccounts(accounts);
    }
    return next;
  },

  signOut(): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  },
};
