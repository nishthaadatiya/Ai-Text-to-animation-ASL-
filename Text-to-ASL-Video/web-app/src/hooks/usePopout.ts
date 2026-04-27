import { useState, useCallback } from "react";

interface UsePopoutReturn {
  isPopout: boolean;
  togglePopout: () => void;
  setPopout: (value: boolean) => void;
}

export const usePopout = (initialState: boolean = false): UsePopoutReturn => {
  const [isPopout, setIsPopout] = useState(initialState);

  const togglePopout = useCallback(() => {
    setIsPopout((prev) => !prev);
  }, []);

  const setPopout = useCallback((value: boolean) => {
    setIsPopout(value);
  }, []);

  return {
    isPopout,
    togglePopout,
    setPopout,
  };
};
