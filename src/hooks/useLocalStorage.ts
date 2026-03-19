import { useCallback, useEffect, useRef, useState } from "react";

const LOCAL_STORAGE_EVENT = "local-storage";

function isCompatibleWithInitialValue<T>(value: unknown, initialValue: T): value is T {
  if (initialValue === null) {
    return value === null;
  }

  if (Array.isArray(initialValue)) {
    return Array.isArray(value);
  }

  if (typeof initialValue === "object") {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  return typeof value === typeof initialValue;
}

function readLocalStorageValue<T>(key: string, initialValue: T): T {
  try {
    const item = window.localStorage.getItem(key);
    if (!item) return initialValue;

    const parsed = JSON.parse(item) as unknown;
    return isCompatibleWithInitialValue(parsed, initialValue) ? parsed : initialValue;
  } catch {
    return initialValue;
  }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const initialValueRef = useRef(initialValue);
  const [storedValue, setStoredValue] = useState<T>(() => readLocalStorageValue(key, initialValue));

  const setValue = useCallback(
    (value: T | ((value: T) => T)) => {
      setStoredValue((prev) => {
        const valueToStore = value instanceof Function ? value(prev) : value;

        try {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
          window.dispatchEvent(
            new CustomEvent(LOCAL_STORAGE_EVENT, {
              detail: { key, value: valueToStore },
            })
          );
        } catch {
          // silently fail
        }

        return valueToStore;
      });
    },
    [key]
  );

  useEffect(() => {
    setStoredValue(readLocalStorageValue(key, initialValueRef.current));

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      try {
        if (!event.newValue) {
          setStoredValue(initialValueRef.current);
          return;
        }

        const parsed = JSON.parse(event.newValue) as unknown;
        setStoredValue(
          isCompatibleWithInitialValue(parsed, initialValueRef.current)
            ? parsed
            : initialValueRef.current
        );
      } catch {
        setStoredValue(initialValueRef.current);
      }
    };

    const handleCustomStorage = (event: Event) => {
      const customEvent = event as CustomEvent<{ key: string; value: T }>;
      if (customEvent.detail?.key !== key) return;
      setStoredValue(
        isCompatibleWithInitialValue(customEvent.detail.value, initialValueRef.current)
          ? customEvent.detail.value
          : initialValueRef.current
      );
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(LOCAL_STORAGE_EVENT, handleCustomStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(LOCAL_STORAGE_EVENT, handleCustomStorage);
    };
  }, [key]);

  return [storedValue, setValue] as const;
}
