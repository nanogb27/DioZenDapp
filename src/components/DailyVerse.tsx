import { getDailyVerse } from "@/data/bible-verses";
import { motion } from "framer-motion";
import { BookOpen, Check } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useXP } from "@/hooks/useXP";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import XPPopup from "./XPPopup";
import { getLocalDateKey } from "@/lib/date";

const today = () => getLocalDateKey();

const DailyVerse = () => {
  const verse = getDailyVerse();
  const { addXP } = useXP();
  const [versesRead, setVersesRead] = useLocalStorage<string[]>("verses-read", []);
  const [showXPPopup, setShowXPPopup] = useState(false);

  const todayStr = today();
  const alreadyRead = versesRead.includes(todayStr);

  const [secondsLeft, setSecondsLeft] = useState(60);
  const [canConfirm, setCanConfirm] = useState(false);

  const formatCountdown = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${String(secs).padStart(2, "0")}`;
  };

  useEffect(() => {
    // Reset and start countdown whenever the daily verse changes or on a new day.
    if (alreadyRead) {
      setCanConfirm(false);
      setSecondsLeft(0);
      return;
    }

    setCanConfirm(false);
    setSecondsLeft(60);

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setCanConfirm(true);
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [todayStr, verse.reference, alreadyRead]);

  const handleVerseRead = () => {
    if (!alreadyRead && canConfirm) {
      addXP(15);
      setVersesRead((prev) => (prev.includes(todayStr) ? prev : [...prev, todayStr]));
      setShowXPPopup(true);
      setTimeout(() => setShowXPPopup(false), 2000);
    }
  };

  return (
    <>
      <XPPopup amount={15} isVisible={showXPPopup} />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-4"
      >
        <motion.div
          className="rounded-2xl bg-primary p-6 shadow-soft"
        >
          <div className="mb-3 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary-foreground/70" />
            <span className="text-sm font-medium uppercase tracking-wider text-primary-foreground/70">
              Versiculo del dia
            </span>
          </div>
          <p className="font-display text-lg italic leading-relaxed text-primary-foreground">
            "{verse.text}"
          </p>
          <p className="mt-3 text-sm font-semibold text-primary-foreground/80">
            - {verse.reference}
          </p>
        </motion.div>

        {/* Reflection prompt */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-display text-lg font-semibold text-foreground mb-3">
            Reflexion diaria
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground mb-4">
            Tomate un momento para meditar en este versiculo. Que te dice Dios a traves de estas palabras hoy? Como puedes aplicarlo a tu vida?
          </p>

          {/* Reflection confirmation */}
          <div className="flex items-center gap-3 rounded-xl bg-accent/5 p-4 border border-accent/20">
            <div className="flex-1">
              <p className="font-semibold text-foreground text-sm">Ya reflexionaste el versiculo?</p>
              <p className="text-xs text-muted-foreground mt-1">
                {alreadyRead
                  ? "Ya confirmaste tu reflexion de hoy."
                  : "Confirma que reflexionaste en la palabra"}
              </p>
            </div>
            {alreadyRead ? (
              <div className="inline-flex items-center rounded-lg bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground">
                <Check className="h-4 w-4 mr-2" />
                Completado
              </div>
            ) : (
              <Button
                onClick={handleVerseRead}
                disabled={!canConfirm}
                className="rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <span>Si, reflexione</span>
                  <span className="ml-2 text-xs font-bold">+15 XP</span>
                  {!canConfirm && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      Espera {formatCountdown(secondsLeft)}
                    </span>
                  )}
                </div>
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default DailyVerse;
