import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PersistedPermitData } from "@/lib/validations/permit";

interface PermitApplicationState {
  step: number;
  data: Partial<PersistedPermitData>;
  setStep: (step: number) => void;
  setData: (data: Partial<PersistedPermitData>) => void;
  reset: () => void;
}

/**
 * Persists the in-progress application to localStorage so a refresh keeps typed
 * data. File uploads are not persisted (browsers cannot serialize File).
 */
export const usePermitApplicationStore = create<PermitApplicationState>()(
  persist(
    (set) => ({
      step: 0,
      data: {},
      setStep: (step) => set({ step }),
      setData: (data) => set({ data }),
      reset: () => set({ step: 0, data: {} }),
    }),
    {
      name: "eilp-permit-application",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ step: state.step, data: state.data }),
    },
  ),
);
