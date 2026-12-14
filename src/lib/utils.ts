import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useUserPreferences } from "@/useCases/useUserPreferences";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function resolveLocaleAndCurrency() {
  const { language, currency } = useUserPreferences.getState().preferences;
  return {
    locale: language === "en" ? "en-US" : "es-CO",
    currency: currency === "USD" ? "USD" : "COP",
  };
}

export function formatCurrency(amount: number): string {
  const { currency } = resolveLocaleAndCurrency();

  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }

  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  const { locale } = resolveLocaleAndCurrency();
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

export function formatShortDate(date: Date | string): string {
  const { locale } = resolveLocaleAndCurrency();
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export function generateQuotationNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return `COT-${year}-${random}`;
}
