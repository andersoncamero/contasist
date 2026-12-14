import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UserPreferences } from "@/entities/User";

const DEFAULT_USER_PREFERENCES: UserPreferences = {
  emailNotifications: true,
  quotationAlerts: true,
  language: "es",
  currency: "COP",
  dateFormat: "DD/MM/YYYY",
};

function normalizeLanguage(value: unknown): UserPreferences["language"] {
  if (value === "en" || value === "en-US") {
    return "en";
  }

  return "es";
}

function normalizeCurrency(value: unknown): UserPreferences["currency"] {
  if (value === "USD") {
    return "USD";
  }

  return "COP";
}

function normalizePreferences(raw?: Partial<Record<keyof UserPreferences, unknown>>): UserPreferences {
  if (!raw) {
    return DEFAULT_USER_PREFERENCES;
  }

  const dateFormat =
    raw.dateFormat === "YYYY-MM-DD" || raw.dateFormat === "MM/DD/YYYY" || raw.dateFormat === "DD/MM/YYYY"
      ? raw.dateFormat
      : DEFAULT_USER_PREFERENCES.dateFormat;

  return {
    emailNotifications:
      typeof raw.emailNotifications === "boolean"
        ? raw.emailNotifications
        : DEFAULT_USER_PREFERENCES.emailNotifications,
    quotationAlerts:
      typeof raw.quotationAlerts === "boolean"
        ? raw.quotationAlerts
        : DEFAULT_USER_PREFERENCES.quotationAlerts,
    language: normalizeLanguage(raw.language),
    currency: normalizeCurrency(raw.currency),
    dateFormat,
  };
}

interface UserPreferencesState {
  preferences: UserPreferences;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
}

export const useUserPreferences = create<UserPreferencesState>()(
  persist(
    (set) => ({
      preferences: DEFAULT_USER_PREFERENCES,

      updatePreferences: (updates) => {
        set((state) => ({
          preferences: normalizePreferences({ ...state.preferences, ...updates }),
        }));
      },

      resetPreferences: () => {
        set({ preferences: DEFAULT_USER_PREFERENCES });
      },
    }),
    {
      name: "ContAsist-user-preferences",
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<UserPreferencesState> | undefined;

        return {
          ...currentState,
          preferences: normalizePreferences(persisted?.preferences),
        };
      },
    },
  ),
);
