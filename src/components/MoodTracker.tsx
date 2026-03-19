import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Sparkles, RefreshCw } from "lucide-react";
import { emotions, getRandomVerseForEmotion, type EmotionVerse } from "@/data/emotion-verses";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useXP } from "@/hooks/useXP";
import XPPopup from "./XPPopup";
import { getLocalDateKey } from "@/lib/date";

interface MoodEmotion {
  emotionId: string;
  verse: EmotionVerse;
  timestamp: number; // When this emotion was logged
}

interface MoodEntry {
  emotions: MoodEmotion[];
  date: string;
}

const isEmotionVerse = (value: unknown): value is EmotionVerse => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<EmotionVerse>;
  return typeof candidate.text === "string" && typeof candidate.reference === "string";
};

const normalizeMoodHistory = (value: unknown): MoodEntry[] => {
  if (!Array.isArray(value)) return [];

  return value.map((entry) => {
    const candidate = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const safeDate =
      typeof candidate.date === "string" && candidate.date.length > 0
        ? candidate.date
        : getLocalDateKey();

    let safeEmotions: MoodEmotion[] = [];

    if (Array.isArray(candidate.emotions)) {
      safeEmotions = candidate.emotions
        .map((emotion) => {
          const emotionCandidate =
            emotion && typeof emotion === "object" ? (emotion as Record<string, unknown>) : {};
          const verse = emotionCandidate.verse;

          if (typeof emotionCandidate.emotionId !== "string" || !isEmotionVerse(verse)) {
            return null;
          }

          return {
            emotionId: emotionCandidate.emotionId,
            verse,
            timestamp:
              typeof emotionCandidate.timestamp === "number" && Number.isFinite(emotionCandidate.timestamp)
                ? emotionCandidate.timestamp
                : 0,
          };
        })
        .filter((emotion): emotion is MoodEmotion => emotion !== null);
    } else if (typeof candidate.emotionId === "string" && isEmotionVerse(candidate.verse)) {
      // Backward compatibility: old format with a single emotion per day.
      safeEmotions = [
        {
          emotionId: candidate.emotionId,
          verse: candidate.verse,
          timestamp:
            typeof candidate.timestamp === "number" && Number.isFinite(candidate.timestamp)
              ? candidate.timestamp
              : 0,
        },
      ];
    }

    return {
      date: safeDate,
      emotions: safeEmotions,
    };
  }).filter((entry): entry is MoodEntry => Array.isArray(entry.emotions) && typeof entry.date === "string");
};

const MoodTracker = () => {
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [currentVerse, setCurrentVerse] = useState<EmotionVerse | null>(null);
  const [storedMoodHistory, setMoodHistory] = useLocalStorage<unknown>("mood-history", []);
  const moodEntries = normalizeMoodHistory(storedMoodHistory);
  const [showXPPopup, setShowXPPopup] = useState(false);
  const { addDailyMoodXP } = useXP();

  const today = getLocalDateKey();
  const todayEntry = moodEntries.find((entry) => entry.date === today);
  const todayEmotions = todayEntry?.emotions || [];

  const handleSelectEmotion = (emotionId: string) => {
    setSelectedEmotion(emotionId);
    const verse = getRandomVerseForEmotion(emotionId);
    setCurrentVerse(verse);

    if (verse) {
      const newMoodEmotion: MoodEmotion = {
        emotionId,
        verse,
        timestamp: Date.now(),
      };

      setMoodHistory((prevRaw) => {
        const prev = normalizeMoodHistory(prevRaw);
        const existingEntry = prev.find((e) => e.date === today);

        if (existingEntry) {
          return prev.map((e) =>
            e.date === today
              ? {
                  ...e,
                  emotions: [...e.emotions, newMoodEmotion],
                }
              : e
          );
        }

        return [{ emotions: [newMoodEmotion], date: today }, ...prev];
      });

      if (addDailyMoodXP()) {
        setShowXPPopup(true);
        setTimeout(() => setShowXPPopup(false), 2000);
      }
    }
  };

  const handleNewVerse = () => {
    if (!selectedEmotion) return;
    const verse = getRandomVerseForEmotion(selectedEmotion);
    setCurrentVerse(verse);

    if (verse) {
      const newMoodEmotion: MoodEmotion = {
        emotionId: selectedEmotion,
        verse,
        timestamp: Date.now(),
      };

      setMoodHistory((prevRaw) => {
        const prev = normalizeMoodHistory(prevRaw);
        const existingEntry = prev.find((e) => e.date === today);

        if (existingEntry) {
          return prev.map((e) =>
            e.date === today
              ? {
                  ...e,
                  emotions: [...e.emotions, newMoodEmotion],
                }
              : e
          );
        }

        return [{ emotions: [newMoodEmotion], date: today }, ...prev];
      });
    }
  };

  const activeEmotion = emotions.find((e) => e.id === selectedEmotion);
  const displayVerse = currentVerse || (todayEmotions.length > 0 ? todayEmotions[todayEmotions.length - 1].verse : null);

  return (
    <div className="space-y-6">
      {/* Emotion selector */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Heart className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold text-foreground">
            ¿Cómo te sientes hoy?
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {emotions.map((emotion) => {
            const isSelected = selectedEmotion === emotion.id;
            const hasEmotion = todayEmotions.some((e) => e.emotionId === emotion.id);
            return (
              <motion.button
                key={emotion.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleSelectEmotion(emotion.id)}
                className={`flex flex-col items-center gap-1 rounded-xl p-3 transition-all ${
                  isSelected
                    ? "ring-2 ring-primary bg-primary/10"
                    : hasEmotion
                    ? "ring-1 ring-accent/50 bg-accent/5"
                    : "hover:bg-muted"
                }`}
              >
                <span className="text-2xl">{emotion.emoji}</span>
                <span className="text-xs font-medium text-foreground">
                  {emotion.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Verse result */}
      <AnimatePresence mode="wait">
        {displayVerse && selectedEmotion && (
          <motion.div
            key={displayVerse.reference}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5 }}
            className="rounded-2xl bg-primary p-6 shadow-soft"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary-foreground/70" />
                <span className="text-sm font-medium uppercase tracking-wider text-primary-foreground/70">
                  Palabra para tu {activeEmotion?.label?.toLowerCase()}
                </span>
              </div>
              <button
                onClick={handleNewVerse}
                className="rounded-full p-1.5 text-primary-foreground/60 hover:bg-primary-foreground/10 transition-colors"
                title="Otro versículo"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
            <p className="font-display text-lg italic leading-relaxed text-primary-foreground">
              "{displayVerse.text}"
            </p>
            <p className="mt-3 text-sm font-semibold text-primary-foreground/80">
              — {displayVerse.reference}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* XP Popup */}
      <XPPopup amount={5} isVisible={showXPPopup} />
    </div>
  );
};

export default MoodTracker;
