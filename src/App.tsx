import { useState, useEffect, useRef } from "react";
import { MotionConfig } from "framer-motion";
import type { Collection, Flashcard, PageRoute, ProgressState, UserProfile } from "./types";
import {
  WORD_OF_THE_DAY_POOL,
  createEmptyProgress,
  getTodayWord,
} from "./data/seedData";
import { authService } from "./lib/authService";
import {
  clearGuestLocalData,
  cloneStarterCollectionsForUser,
  collectionsRepository,
  loadLocalCollections,
  persistLocalCollections,
} from "./lib/collectionsRepository";
import { Navbar } from "./components/Navbar";
import { AuthModal } from "./components/AuthModal";
import { LandingPage } from "./components/LandingPage";
import { Dashboard } from "./components/Dashboard";
import { FlashcardsView } from "./components/FlashcardsView";
import { QuizView } from "./components/QuizView";
import { CollectionsView } from "./components/CollectionsView";
import { UploadPage } from "./components/UploadPage";
import { Footer } from "./components/Footer";

function progressKey(userId: string | null): string {
  return `hallo_karte_progress_v2:${userId || "guest"}`;
}

function loadProgress(userId: string | null): ProgressState {
  try {
    const raw = localStorage.getItem(progressKey(userId));
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const today = new Date().toISOString().slice(0, 10);
    return {
      totalScore: typeof parsed.totalScore === "number" ? Math.max(0, parsed.totalScore) : 0,
      todayLearned:
        parsed.lastStudyDate === today && typeof parsed.todayLearned === "number"
          ? Math.max(0, parsed.todayLearned)
          : 0,
      lastStudyDate: today,
      quizzesCompleted: typeof parsed.quizzesCompleted === "number" ? Math.max(0, parsed.quizzesCompleted) : 0,
      bestQuizAccuracy: typeof parsed.bestQuizAccuracy === "number" ? Math.max(0, parsed.bestQuizAccuracy) : 0,
    };
  } catch {
    return createEmptyProgress();
  }
}

function saveProgress(userId: string | null, progress: ProgressState): void {
  try {
    localStorage.setItem(progressKey(userId), JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export default function App() {
  const [page, setPage] = useState<PageRoute>("landing");
  const [user, setUser] = useState<UserProfile | null>(() => authService.getCurrentUser());
  const userId = user?.id ?? null;

  const initialUserId = authService.getCurrentUser()?.id ?? null;
  const [collectionsSlice, setCollectionsSlice] = useState<{
    ownerId: string | null;
    items: Collection[];
  }>(() => ({
    ownerId: initialUserId,
    items: loadLocalCollections(initialUserId),
  }));
  const [progressSlice, setProgressSlice] = useState<{
    ownerId: string | null;
    value: ProgressState;
  }>(() => ({
    ownerId: initialUserId,
    value: loadProgress(initialUserId),
  }));
  const collections = collectionsSlice.ownerId === userId ? collectionsSlice.items : [];
  const progress = progressSlice.ownerId === userId ? progressSlice.value : createEmptyProgress();

  const setCollections = (updater: Collection[] | ((prev: Collection[]) => Collection[])) => {
    setCollectionsSlice((prev) => {
      const base = prev.ownerId === userId ? prev.items : [];
      const next = typeof updater === "function" ? updater(base) : updater;
      return { ownerId: userId, items: next };
    });
  };

  const setProgress = (updater: ProgressState | ((prev: ProgressState) => ProgressState)) => {
    setProgressSlice((prev) => {
      const base = prev.ownerId === userId ? prev.value : createEmptyProgress();
      const next = typeof updater === "function" ? updater(base) : updater;
      return { ownerId: userId, value: next };
    });
  };

  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(() => {
    const initialCols = loadLocalCollections(initialUserId);
    return initialCols[0]?.id ?? null;
  });
  const [wordIndex, setWordIndex] = useState<number>(() => {
    const today = getTodayWord();
    const idx = WORD_OF_THE_DAY_POOL.findIndex((w) => w.id === today.id);
    return idx >= 0 ? idx : 0;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  const activeUserIdRef = useRef<string | null>(userId);
  activeUserIdRef.current = userId;

  // Switch & isolate both progress and collections strictly per authenticated user
  useEffect(() => {
    let active = true;

    const localCols = loadLocalCollections(userId);
    setCollectionsSlice({ ownerId: userId, items: localCols });
    setProgressSlice({ ownerId: userId, value: loadProgress(userId) });
    setActiveCollectionId(localCols[0]?.id ?? null);

    if (!userId) {
      return () => {
        active = false;
      };
    }

    void collectionsRepository.fetchAll(userId).then(({ collections: loaded }) => {
      if (!active || activeUserIdRef.current !== userId) return;
      setCollectionsSlice({ ownerId: userId, items: loaded });
      setActiveCollectionId((prev) =>
        prev && loaded.some((c) => c.id === prev) ? prev : loaded[0]?.id ?? null
      );
    });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (collectionsSlice.ownerId !== userId) return;
    if (!userId) return;
    persistLocalCollections(userId, collectionsSlice.items);
  }, [collectionsSlice, userId]);

  useEffect(() => {
    if (progressSlice.ownerId !== userId) return;
    if (!userId) return;
    saveProgress(userId, progressSlice.value);
  }, [progressSlice, userId]);

  const navigate = (nextPage: PageRoute) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenAuth = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignOut = () => {
    authService.signOut();
    clearGuestLocalData();
    try {
      localStorage.removeItem(progressKey(null));
    } catch {
      // Ignore storage errors
    }
    setUser(null);
    setCollectionsSlice({ ownerId: null, items: [] });
    setProgressSlice({ ownerId: null, value: createEmptyProgress() });
    setActiveCollectionId(null);
    navigate("landing");
  };

  const handleUpdateGoal = (goal: number) => {
    const updated = authService.updateProfile({ dailyGoal: goal });
    if (updated) {
      setUser(updated);
    }
  };

  const handleToggleLearned = (collectionId: string, cardId: string, learned: boolean) => {
    const col = collections.find((c) => c.id === collectionId);
    const existing = col?.cards.find((c) => c.id === cardId);
    if (!existing) return;

    const newlyLearned = learned && !existing.learned;
    const updatedCard: Flashcard = {
      ...existing,
      learned,
      reviewCount: existing.reviewCount + 1,
    };

    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, cards: c.cards.map((card) => (card.id === cardId ? updatedCard : card)) }
          : c
      )
    );

    void collectionsRepository.updateCard(userId, cardId, updatedCard, { learned });

    if (newlyLearned) {
      const today = new Date().toISOString().slice(0, 10);
      setProgress((prev) => ({
        ...prev,
        totalScore: prev.totalScore + 10,
        todayLearned: prev.lastStudyDate === today ? prev.todayLearned + 1 : 1,
        lastStudyDate: today,
      }));
    }
  };

  const handleToggleFavorite = (collectionId: string, cardId: string) => {
    const col = collections.find((c) => c.id === collectionId);
    const existing = col?.cards.find((c) => c.id === cardId);
    if (!existing) return;

    const updatedCard: Flashcard = { ...existing, favorite: !existing.favorite };
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, cards: c.cards.map((card) => (card.id === cardId ? updatedCard : card)) }
          : c
      )
    );

    void collectionsRepository.updateCard(userId, cardId, updatedCard, {
      favorite: updatedCard.favorite,
    });
  };

  const handleQuizScoreDelta = (delta: number) => {
    setProgress((prev) => ({
      ...prev,
      totalScore: Math.max(0, prev.totalScore + delta),
    }));
  };

  const handleQuizComplete = ({
    correct,
    total,
  }: {
    correct: number;
    wrong: number;
    total: number;
  }) => {
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    setProgress((prev) => ({
      ...prev,
      quizzesCompleted: prev.quizzesCompleted + 1,
      bestQuizAccuracy: Math.max(prev.bestQuizAccuracy, accuracy),
    }));
  };

  const handleSavePdfCollection = (newCol: Collection) => {
    setCollections((prev) => [newCol, ...prev]);
    setActiveCollectionId(newCol.id);
    void collectionsRepository.createCollectionWithCards(userId, newCol);
    navigate("flashcards");
  };

  const handleCreateCollection = (col: Omit<Collection, "id" | "createdAt" | "cards">) => {
    const created: Collection = {
      ...col,
      id: collectionsRepository.createId(),
      createdAt: new Date().toISOString().slice(0, 10),
      cards: [],
    };
    setCollections((prev) => [created, ...prev]);
    void collectionsRepository.createCollectionWithCards(userId, created);
  };

  const handleImportStarterDecks = () => {
    const cloned = cloneStarterCollectionsForUser();
    setCollections((prev) => [...cloned, ...prev]);
    setActiveCollectionId(cloned[0]?.id ?? null);
    for (const col of cloned) {
      void collectionsRepository.createCollectionWithCards(userId, col);
    }
  };

  const handleUpdateCollection = (
    collectionId: string,
    patch: Pick<Collection, "title" | "description" | "level" | "accent">
  ) => {
    setCollections((prev) =>
      prev.map((col) => (col.id === collectionId ? { ...col, ...patch } : col))
    );
    void collectionsRepository.updateCollection(userId, collectionId, patch);
  };

  const handleAddCard = (
    collectionId: string,
    card: Omit<Flashcard, "id" | "learned" | "reviewCount">
  ) => {
    const nextCard: Flashcard = {
      ...card,
      id: collectionsRepository.createId(),
      learned: false,
      reviewCount: 0,
    };
    setCollections((prev) =>
      prev.map((col) =>
        col.id === collectionId ? { ...col, cards: [nextCard, ...col.cards] } : col
      )
    );
    void collectionsRepository.createCard(userId, collectionId, nextCard);
  };

  const handleUpdateCard = (
    collectionId: string,
    cardId: string,
    patch: Partial<Flashcard>
  ) => {
    const col = collections.find((c) => c.id === collectionId);
    const existing = col?.cards.find((c) => c.id === cardId);
    if (!existing) return;

    const updatedCard: Flashcard = { ...existing, ...patch };
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, cards: c.cards.map((card) => (card.id === cardId ? updatedCard : card)) }
          : c
      )
    );

    void collectionsRepository.updateCard(userId, cardId, updatedCard, patch);
  };

  const handleDeleteCard = (collectionId: string, cardId: string) => {
    setCollections((prev) =>
      prev.map((col) => {
        if (col.id !== collectionId) return col;
        return {
          ...col,
          cards: col.cards.filter((card) => card.id !== cardId),
        };
      })
    );
    void collectionsRepository.deleteCard(userId, cardId);
  };

  const handleDeleteCollection = (collectionId: string) => {
    const target = collections.find((c) => c.id === collectionId);
    const cardIds = target ? target.cards.map((c) => c.id) : [];
    setCollections((prev) => prev.filter((col) => col.id !== collectionId));
    if (activeCollectionId === collectionId) {
      setActiveCollectionId(collections.find((c) => c.id !== collectionId)?.id ?? null);
    }
    void collectionsRepository.deleteCollection(userId, collectionId, cardIds);
  };

  const totalCards = collections.reduce((sum, col) => sum + col.cards.length, 0);
  const wordOfTheDay = WORD_OF_THE_DAY_POOL[wordIndex] ?? WORD_OF_THE_DAY_POOL[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#FFF9F0] text-[#0F172A]">
        <Navbar
          currentPage={page}
          onNavigate={navigate}
          user={user}
          onOpenAuth={handleOpenAuth}
          onSignOut={handleSignOut}
          onUpdateGoal={handleUpdateGoal}
        />

        <main className="flex-1">
          {page === "landing" && (
            <LandingPage
              onEnterDashboard={() => navigate("dashboard")}
              onOpenUpload={() => navigate("upload")}
              onOpenQuiz={() => navigate("quiz")}
              totalCards={totalCards}
              collectionCount={collections.length}
            />
          )}

          {page === "dashboard" && (
            <Dashboard
              user={user}
              collections={collections}
              progress={progress}
              wordOfTheDay={wordOfTheDay}
              onShuffleWord={() =>
                setWordIndex((prev) => (prev + 1) % WORD_OF_THE_DAY_POOL.length)
              }
              onOpenUpload={() => navigate("upload")}
              onOpenCollections={() => navigate("collections")}
              onImportStarterDecks={handleImportStarterDecks}
              onStartQuiz={(colId) => {
                if (colId) setActiveCollectionId(colId);
                navigate("quiz");
              }}
              onStudyCollection={(colId) => {
                setActiveCollectionId(colId);
                navigate("flashcards");
              }}
              onOpenAuth={() => handleOpenAuth("signup")}
            />
          )}

          {page === "upload" && (
            <UploadPage
              onSaveCollection={handleSavePdfCollection}
              onCancel={() => navigate("dashboard")}
            />
          )}

          {page === "flashcards" && (
            <FlashcardsView
              collections={collections}
              initialCollectionId={activeCollectionId}
              onSelectCollection={(id) => setActiveCollectionId(id)}
              onToggleLearned={handleToggleLearned}
              onToggleFavorite={handleToggleFavorite}
              onStartQuiz={(colId) => {
                if (colId) setActiveCollectionId(colId);
                navigate("quiz");
              }}
            />
          )}

          {page === "quiz" && (
            <QuizView
              collections={collections}
              initialCollectionId={activeCollectionId}
              totalScore={progress.totalScore}
              onScoreDelta={handleQuizScoreDelta}
              onQuizComplete={handleQuizComplete}
              onBackToDashboard={() => navigate("dashboard")}
            />
          )}

          {page === "collections" && (
            <CollectionsView
              collections={collections}
              isLoggedIn={Boolean(user)}
              onOpenAuth={() => handleOpenAuth("login")}
              onStudyCollection={(colId) => {
                setActiveCollectionId(colId);
                navigate("flashcards");
              }}
              onQuizCollection={(colId) => {
                setActiveCollectionId(colId);
                navigate("quiz");
              }}
              onOpenUpload={() => navigate("upload")}
              onImportStarterDecks={handleImportStarterDecks}
              onCreateCollection={handleCreateCollection}
              onUpdateCollection={handleUpdateCollection}
              onDeleteCollection={handleDeleteCollection}
              onAddCard={handleAddCard}
              onUpdateCard={handleUpdateCard}
              onDeleteCard={handleDeleteCard}
              onToggleFavorite={handleToggleFavorite}
            />
          )}
        </main>

        <Footer onNavigate={navigate} />

        <AuthModal
          open={authModalOpen}
          initialMode={authMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(profile) => {
            setUser(profile);
            navigate("dashboard");
          }}
        />
      </div>
    </MotionConfig>
  );
}
