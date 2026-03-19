import { useEffect } from "react";
import { useLocalStorage } from "./useLocalStorage";
import { getLocalDateKey } from "@/lib/date";

interface XPData {
  totalXP: number;
  diaryXPDate: string; // Last date diary XP was earned
  moodXPDate: string; // Last date mood XP was earned
}

const DEFAULT_XP_DATA: XPData = {
  totalXP: 0,
  diaryXPDate: "",
  moodXPDate: "",
};

const normalizeXPData = (value: unknown): XPData => {
  if (typeof value === "number") {
    return {
      totalXP: Number.isFinite(value) ? value : 0,
      diaryXPDate: "",
      moodXPDate: "",
    };
  }

  if (!value || typeof value !== "object") {
    return DEFAULT_XP_DATA;
  }

  const candidate = value as Partial<XPData>;

  return {
    totalXP:
      typeof candidate.totalXP === "number" && Number.isFinite(candidate.totalXP)
        ? candidate.totalXP
        : 0,
    diaryXPDate: typeof candidate.diaryXPDate === "string" ? candidate.diaryXPDate : "",
    moodXPDate: typeof candidate.moodXPDate === "string" ? candidate.moodXPDate : "",
  };
};

export const levels = [
  { level: 1, label: "Buscador", minXP: 0, emoji: "🌱", description: "Apenas comenzando tu camino espiritual" },
  { level: 2, label: "Discípulo", minXP: 100, emoji: "📖", description: "Comprometido con el crecimiento" },
  { level: 3, label: "Apóstol", minXP: 300, emoji: "⚔️", description: "Viviendo con propósito y convicción" },
  { level: 4, label: "Sabio Estoico", minXP: 600, emoji: "🧘", description: "Dominas la paz interior" },
  { level: 5, label: "Iluminado", minXP: 1000, emoji: "✨", description: "Tu luz brilla en la oscuridad" },
  { level: 6, label: "Maestro Espiritual", minXP: 1500, emoji: "👑", description: "Eres guía de otros" },
];

export const getLevelByXP = (xp: number) => {
  for (let i = levels.length - 1; i >= 0; i--) {
    if (xp >= levels[i].minXP) {
      return levels[i];
    }
  }
  return levels[0];
};

export const getNextLevel = (xp: number) => {
  const currentLevel = getLevelByXP(xp);
  const nextLevelIdx = levels.findIndex((l) => l.level === currentLevel.level) + 1;
  if (nextLevelIdx < levels.length) {
    return levels[nextLevelIdx];
  }
  return null;
};

export const getProgressToNextLevel = (xp: number) => {
  const currentLevel = getLevelByXP(xp);
  const nextLevel = getNextLevel(xp);

  if (!nextLevel) return 100;

  const levelDiff = nextLevel.minXP - currentLevel.minXP;
  const currentDiff = xp - currentLevel.minXP;
  return Math.min(100, (currentDiff / levelDiff) * 100);
};

export const useXP = () => {
  const [rawXPData, setXPData] = useLocalStorage<unknown>("xp-data", DEFAULT_XP_DATA);
  const xpData = normalizeXPData(rawXPData);

  useEffect(() => {
    const isAlreadyNormalized = JSON.stringify(rawXPData) === JSON.stringify(xpData);
    if (!isAlreadyNormalized) {
      setXPData(xpData);
    }
  }, [rawXPData, setXPData, xpData]);

  const currentLevel = getLevelByXP(xpData.totalXP);
  const nextLevel = getNextLevel(xpData.totalXP);
  const progressPercent = getProgressToNextLevel(xpData.totalXP);

  const addXP = (amount: number) => {
    const sanitizedAmount = Number.isFinite(amount) ? Math.trunc(amount) : 0;
    if (sanitizedAmount <= 0) return;

    setXPData((prev) => {
      const normalizedPrev = normalizeXPData(prev);
      return {
        ...normalizedPrev,
        totalXP: normalizedPrev.totalXP + sanitizedAmount,
      };
    });
  };

  const today = getLocalDateKey();
  const hasDailyDiaryXP = xpData.diaryXPDate === today;
  const hasDailyMoodXP = xpData.moodXPDate === today;

  const addDailyDiaryXP = () => {
    if (hasDailyDiaryXP) {
      return false; // Already earned today
    }

    setXPData((prev) => {
      const normalizedPrev = normalizeXPData(prev);
      return {
        ...normalizedPrev,
        totalXP: normalizedPrev.totalXP + 10,
        diaryXPDate: today,
      };
    });

    return true;
  };

  const addDailyMoodXP = () => {
    if (hasDailyMoodXP) {
      return false; // Already earned today
    }

    setXPData((prev) => {
      const normalizedPrev = normalizeXPData(prev);
      return {
        ...normalizedPrev,
        totalXP: normalizedPrev.totalXP + 5,
        moodXPDate: today,
      };
    });

    return true;
  };

  return {
    totalXP: xpData.totalXP,
    currentLevel,
    nextLevel,
    progressPercent,
    addXP,
    addDailyDiaryXP,
    addDailyMoodXP,
    hasDailyDiaryXP,
    hasDailyMoodXP,
  };
};
