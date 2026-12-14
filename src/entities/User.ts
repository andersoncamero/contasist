export type UserRole = "ADMIN" | "ACCOUNTANT" | "AUXILIARY" | "USER";

export interface User {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  location?: string;
  avatarUrl?: string;
  role: UserRole;
  companyId?: number;
  createdAt: Date;
}

export interface UserPreferences {
  emailNotifications: boolean;
  quotationAlerts: boolean;
  language: "es" | "en";
  currency: "COP" | "USD";
  dateFormat: "DD/MM/YYYY" | "YYYY-MM-DD" | "MM/DD/YYYY";
}
