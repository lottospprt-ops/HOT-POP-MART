import { useState, useEffect, useRef } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousDelayRef = useRef(delay);

  useEffect(() => {
    // Validate delay parameter
    if (delay < 0) {
      console.warn('useDebounce: delay should be a positive number');
      return;
    }

    // Only reset timeout if value changed or delay actually changed
    const delayChanged = previousDelayRef.current !== delay;
    if (delayChanged) {
      previousDelayRef.current = delay;
    }

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay]);

  return debouncedValue;
}