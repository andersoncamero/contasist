import { create } from "zustand";
import { persist } from "zustand/middleware";
import { User, UserRole } from "@/entities/User";
import { apiFetch, setActiveCompanyHeaderId } from "@/services/apiConfig";

const HTTP_STATUS_BAD_REQUEST = 400;
const HTTP_STATUS_UNAUTHORIZED = 401;
const HTTP_STATUS_CONFLICT = 409;

const SERVER_CONNECTION_ERROR = "No se pudo conectar con el servidor";
const EMAIL_ALREADY_REGISTERED_ERROR = "Este correo electrónico ya está registrado";
const INVALID_CREDENTIALS_ERROR = "Correo electrónico o contraseña incorrectos";
const SESSION_EXPIRED_ERROR = "Tu sesión ha expirado. Inicia sesión nuevamente";
const INCORRECT_CURRENT_PASSWORD_ERROR = "La contraseña actual es incorrecta";
const DEFAULT_REGISTER_ERROR = "No se pudo crear la cuenta";
const DEFAULT_LOGIN_ERROR = "No se pudo iniciar sesión";
const DEFAULT_PROFILE_UPDATE_ERROR = "No se pudo actualizar el perfil";
const DEFAULT_PASSWORD_CHANGE_ERROR = "No se pudo actualizar la contraseña";

const VALID_USER_ROLES: readonly UserRole[] = [
  "ADMIN",
  "ACCOUNTANT",
  "AUXILIARY",
  "USER",
];

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  avatarUrl?: string;
}

interface AuthResult {
  success: boolean;
  error?: string;
}

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  register: (email: string, password: string, name: string) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
}

interface ApiUserResponse {
  id: number | string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  location?: string;
  avatarUrl?: string;
  role?: string;
  companyId?: number;
  createdAt?: string;
  created_at?: string;
}

interface ApiAuthSuccessResponse {
  message?: string;
  user?: ApiUserResponse;
}

interface ApiErrorResponse {
  error?: string;
  message?: string;
}

function normalizeUserRole(role?: string): UserRole {
  const normalized = role?.trim().toUpperCase() as UserRole | undefined;

  if (normalized && VALID_USER_ROLES.includes(normalized)) {
    return normalized;
  }

  return "USER";
}

function mapApiUser(apiUser: ApiUserResponse): User {
  const rawCreatedAt = apiUser.createdAt ?? apiUser.created_at;

  return {
    id: String(apiUser.id),
    email: apiUser.email,
    name: apiUser.name,
    firstName: apiUser.firstName ?? "",
    lastName: apiUser.lastName ?? "",
    phone: apiUser.phone ?? "",
    location: apiUser.location ?? "",
    avatarUrl: apiUser.avatarUrl ?? "",
    role: normalizeUserRole(apiUser.role),
    companyId: apiUser.companyId,
    createdAt: rawCreatedAt ? new Date(rawCreatedAt) : new Date(),
  };
}

async function parseJsonSafely<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function extractErrorMessage(data: ApiErrorResponse | null, fallback: string): string {
  return data?.message || data?.error || fallback;
}

async function fetchAuthenticatedUser(): Promise<User | null> {
  try {
    const response = await apiFetch("/auth/me", { method: "GET" });
    if (!response.ok) return null;

    const data = await parseJsonSafely<ApiAuthSuccessResponse>(response);
    if (!data?.user) return null;

    return mapApiUser(data.user);
  } catch {
    return null;
  }
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      currentUser: null,
      isAuthenticated: false,
      isLoading: false,

      register: async (email, password, name) => {
        set({ isLoading: true });

        let response: Response;

        try {
          response = await apiFetch("/auth/sign-up", {
            method: "POST",
            body: JSON.stringify({
              email: email.trim(),
              password,
              name: name.trim(),
            }),
          });
        } catch {
          set({ isLoading: false });
          return { success: false, error: SERVER_CONNECTION_ERROR };
        }

        const data = await parseJsonSafely<ApiAuthSuccessResponse & ApiErrorResponse>(response);

        if (!response.ok) {
          set({ isLoading: false });

          if (response.status === HTTP_STATUS_CONFLICT) {
            return { success: false, error: EMAIL_ALREADY_REGISTERED_ERROR };
          }

          return {
            success: false,
            error: extractErrorMessage(data, DEFAULT_REGISTER_ERROR),
          };
        }

        const user = data?.user
          ? mapApiUser(data.user)
          : await fetchAuthenticatedUser();

        set({
          currentUser: user,
          isAuthenticated: true,
          isLoading: false,
        });

        return { success: true };
      },

      login: async (email, password) => {
        set({ isLoading: true });

        let response: Response;

        try {
          response = await apiFetch("/auth/login", {
            method: "POST",
            body: JSON.stringify({
              email: email.trim(),
              password,
            }),
          });
        } catch {
          set({ isLoading: false });
          return { success: false, error: SERVER_CONNECTION_ERROR };
        }

        const data = await parseJsonSafely<ApiAuthSuccessResponse & ApiErrorResponse>(response);

        if (!response.ok) {
          set({ isLoading: false });

          if (response.status === HTTP_STATUS_UNAUTHORIZED) {
            return { success: false, error: INVALID_CREDENTIALS_ERROR };
          }

          return {
            success: false,
            error: extractErrorMessage(data, DEFAULT_LOGIN_ERROR),
          };
        }

        const user = data?.user
          ? mapApiUser(data.user)
          : await fetchAuthenticatedUser();

        set({
          currentUser: user,
          isAuthenticated: true,
          isLoading: false,
        });

        return { success: true };
      },

      logout: async () => {
        try {
          await apiFetch("/auth/logout", { method: "POST" });
        } catch {
          // Clear local session state even if the network request fails.
        } finally {
          setActiveCompanyHeaderId(null);
          set({
            currentUser: null,
            isAuthenticated: false,
          });
        }
      },

      fetchCurrentUser: async () => {
        const user = await fetchAuthenticatedUser();

        if (!user) {
          set({ currentUser: null, isAuthenticated: false });
          return;
        }

        set({ currentUser: user, isAuthenticated: true });
      },

      updateProfile: async (payload) => {
        set({ isLoading: true });

        let response: Response;

        try {
          response = await apiFetch("/auth/me", {
            method: "PUT",
            body: JSON.stringify(payload),
          });
        } catch {
          set({ isLoading: false });
          return { success: false, error: SERVER_CONNECTION_ERROR };
        }

        const data = await parseJsonSafely<ApiAuthSuccessResponse & ApiErrorResponse>(response);

        if (!response.ok) {
          set({ isLoading: false });

          if (response.status === HTTP_STATUS_UNAUTHORIZED) {
            return { success: false, error: SESSION_EXPIRED_ERROR };
          }

          if (response.status === HTTP_STATUS_CONFLICT) {
            return { success: false, error: EMAIL_ALREADY_REGISTERED_ERROR };
          }

          return {
            success: false,
            error: extractErrorMessage(data, DEFAULT_PROFILE_UPDATE_ERROR),
          };
        }

        const updatedUser = data?.user
          ? mapApiUser(data.user)
          : await fetchAuthenticatedUser();

        set((state) => ({
          currentUser: updatedUser ?? (state.currentUser ? { ...state.currentUser, ...payload } : null),
          isLoading: false,
        }));

        return { success: true };
      },

      changePassword: async (currentPassword, newPassword) => {
        set({ isLoading: true });

        let response: Response;

        try {
          response = await apiFetch("/auth/password", {
            method: "PUT",
            body: JSON.stringify({ currentPassword, newPassword }),
          });
        } catch {
          set({ isLoading: false });
          return { success: false, error: SERVER_CONNECTION_ERROR };
        }

        const data = await parseJsonSafely<ApiErrorResponse>(response);

        set({ isLoading: false });

        if (!response.ok) {
          if (response.status === HTTP_STATUS_BAD_REQUEST) {
            return { success: false, error: INCORRECT_CURRENT_PASSWORD_ERROR };
          }

          if (response.status === HTTP_STATUS_UNAUTHORIZED) {
            return { success: false, error: SESSION_EXPIRED_ERROR };
          }

          return {
            success: false,
            error: extractErrorMessage(data, DEFAULT_PASSWORD_CHANGE_ERROR),
          };
        }

        return { success: true };
      },
    }),
    {
      name: "ContAsist-auth",
      partialize: (state) => ({
        currentUser: state.currentUser,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
