export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8082/api/v1";

const COMPANY_STORAGE_KEY = "ContAsist-company";

let activeCompanyHeaderId: number | null = null;

export function setActiveCompanyHeaderId(companyId: number | null): void {
  activeCompanyHeaderId = companyId && companyId > 0 ? companyId : null;
}

function resolveActiveCompanyId(): number | null {
  if (activeCompanyHeaderId && activeCompanyHeaderId > 0) {
    return activeCompanyHeaderId;
  }

  try {
    const raw = localStorage.getItem(COMPANY_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as { state?: { activeCompanyId?: number | null } };
    const storedId = parsed?.state?.activeCompanyId;

    if (typeof storedId === "number" && storedId > 0) {
      activeCompanyHeaderId = storedId;
      return storedId;
    }
  } catch {
    return null;
  }

  return null;
}

export const getAuthHeader = (): HeadersInit => ({
  "Content-Type": "application/json",
});

const BACKEND_ERROR_TRANSLATIONS: Record<string, string> = {
  "X-Company-ID header is required": "Primero debes crear o seleccionar una empresa activa",
  "forbidden: no access to company": "No tienes acceso a la empresa seleccionada",
  "missing or malformed jwt": "Tu sesión ha expirado. Inicia sesión nuevamente",
  Unauthorized: "Tu sesión ha expirado. Inicia sesión nuevamente",
};

export function formatApiErrorMessage(rawMessage: string | undefined, fallback: string): string {
  const trimmed = rawMessage?.trim();

  if (!trimmed) {
    return fallback;
  }

  return BACKEND_ERROR_TRANSLATIONS[trimmed] ?? trimmed;
}

export function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const companyId = resolveActiveCompanyId();
  if (companyId && !headers.has("X-Company-ID")) {
    headers.set("X-Company-ID", String(companyId));
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
}
