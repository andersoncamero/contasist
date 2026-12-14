import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Company,
  CompanyModules,
  CompanyNITLookupResult,
  CreateCompanyPayload,
  DEFAULT_COMPANY_MODULES,
  UpdateCompanyPayload,
} from "@/entities/Company";
import { apiFetch, setActiveCompanyHeaderId } from "@/services/apiConfig";
import { useBusiness } from "@/useCases/useBusiness";

interface ApiCompanyResponse {
  id: number;
  ownerId?: number;
  name: string;
  nit: string;
  economicActivity?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  logo?: string;
  pdfHeaderImage?: string;
  pdfShowBorder?: boolean;
  defaultTaxRate?: number;
  enabledModules?: Partial<CompanyModules>;
  status?: string;
  createdAt?: string;
}

interface CompanyActionResult {
  success: boolean;
  company?: Company;
  error?: string;
}

interface CompanyState {
  companies: Company[];
  activeCompanyId: number | null;
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;

  fetchCompanies: () => Promise<void>;
  setActiveCompany: (companyId: number) => void;
  createCompany: (payload: CreateCompanyPayload) => Promise<CompanyActionResult>;
  updateCompany: (companyId: number, payload: UpdateCompanyPayload) => Promise<CompanyActionResult>;
  clearCompanies: () => void;
}

function mapApiCompany(api: ApiCompanyResponse): Company {
  return {
    id: api.id,
    ownerId: api.ownerId,
    name: api.name,
    nit: api.nit,
    economicActivity: api.economicActivity ?? "",
    email: api.email ?? "",
    phone: api.phone ?? "",
    address: api.address ?? "",
    website: api.website ?? "",
    logo: api.logo ?? "",
    pdfHeaderImage: api.pdfHeaderImage ?? "",
    pdfShowBorder: api.pdfShowBorder ?? true,
    defaultTaxRate: api.defaultTaxRate ?? 0,
    enabledModules: {
      ...DEFAULT_COMPANY_MODULES,
      ...(api.enabledModules ?? {}),
    },
    status: api.status ?? "ACTIVE",
    createdAt: api.createdAt,
  };
}

function syncBusinessStore(company: Company | null): void {
  if (!company) {
    return;
  }

  useBusiness.setState({
    businessInfo: {
      name: company.name,
      logo: company.logo || undefined,
      email: company.email,
      phone: company.phone,
      address: company.address,
      taxId: company.nit,
      website: company.website || undefined,
      defaultTaxRate: String(company.defaultTaxRate ?? 0),
      pdfHeader: {
        headerImage: company.pdfHeaderImage || undefined,
        showBorder: company.pdfShowBorder,
      },
    },
  });
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string; error?: string };
    return data.message || data.error || fallback;
  } catch {
    return fallback;
  }
}

export const useCompany = create<CompanyState>()(
  persist(
    (set, get) => ({
      companies: [],
      activeCompanyId: null,
      isLoading: false,
      hasLoaded: false,
      error: null,

      fetchCompanies: async () => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiFetch("/companies", { method: "GET" });

          if (!response.ok) {
            const message = await parseErrorMessage(response, "No se pudieron cargar las empresas");
            set({ isLoading: false, hasLoaded: true, error: message });
            return;
          }

          const rawList = (await response.json()) as ApiCompanyResponse[];
          const companies = Array.isArray(rawList) ? rawList.map(mapApiCompany) : [];

          const currentId = get().activeCompanyId;
          const matchingCompany = companies.find((company) => company.id === currentId);
          const nextActive = matchingCompany ?? companies[0] ?? null;
          const nextActiveId = nextActive ? nextActive.id : null;

          setActiveCompanyHeaderId(nextActiveId);
          syncBusinessStore(nextActive);

          set({
            companies,
            activeCompanyId: nextActiveId,
            isLoading: false,
            hasLoaded: true,
            error: null,
          });
        } catch {
          set({
            isLoading: false,
            hasLoaded: true,
            error: "No se pudo conectar con el servidor",
          });
        }
      },

      setActiveCompany: (companyId) => {
        const company = get().companies.find((item) => item.id === companyId) ?? null;
        setActiveCompanyHeaderId(companyId);
        syncBusinessStore(company);
        set({ activeCompanyId: companyId });
      },

      createCompany: async (payload) => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiFetch("/companies", {
            method: "POST",
            body: JSON.stringify(payload),
          });

          if (!response.ok) {
            const message = await parseErrorMessage(response, "No se pudo crear la empresa");
            set({ isLoading: false, error: message });
            return { success: false, error: message };
          }

          const created = mapApiCompany((await response.json()) as ApiCompanyResponse);
          setActiveCompanyHeaderId(created.id);
          syncBusinessStore(created);

          set((state) => ({
            companies: [created, ...state.companies],
            activeCompanyId: created.id,
            isLoading: false,
            hasLoaded: true,
            error: null,
          }));

          return { success: true, company: created };
        } catch {
          set({ isLoading: false, error: "No se pudo conectar con el servidor" });
          return { success: false, error: "No se pudo conectar con el servidor" };
        }
      },

      updateCompany: async (companyId, payload) => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiFetch(`/companies/${companyId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });

          if (!response.ok) {
            const message = await parseErrorMessage(response, "No se pudo actualizar la empresa");
            set({ isLoading: false, error: message });
            return { success: false, error: message };
          }

          const updated = mapApiCompany((await response.json()) as ApiCompanyResponse);

          if (get().activeCompanyId === updated.id) {
            syncBusinessStore(updated);
          }

          set((state) => ({
            companies: state.companies.map((item) => (item.id === updated.id ? updated : item)),
            isLoading: false,
            error: null,
          }));

          return { success: true, company: updated };
        } catch {
          set({ isLoading: false, error: "No se pudo conectar con el servidor" });
          return { success: false, error: "No se pudo conectar con el servidor" };
        }
      },

      clearCompanies: () => {
        setActiveCompanyHeaderId(null);
        set({
          companies: [],
          activeCompanyId: null,
          isLoading: false,
          hasLoaded: false,
          error: null,
        });
      },
    }),
    {
      name: "ContAsist-company",
      partialize: (state) => ({
        activeCompanyId: state.activeCompanyId,
      }),
    },
  ),
);

export function useActiveCompany(): Company | null {
  return useCompany(
    (state) => state.companies.find((company) => company.id === state.activeCompanyId) ?? null,
  );
}

export async function lookupCompanyByNIT(
  nit: string,
): Promise<{ success: boolean; data?: CompanyNITLookupResult; error?: string }> {
  const trimmed = nit.trim();
  if (!trimmed) {
    return { success: false, error: "Ingresa un NIT para consultar" };
  }

  try {
    const response = await apiFetch(`/companies/lookup/${encodeURIComponent(trimmed)}`, {
      method: "GET",
    });

    if (!response.ok) {
      const message = await parseErrorMessage(response, "No se pudo consultar el NIT");
      return { success: false, error: message };
    }

    const data = (await response.json()) as CompanyNITLookupResult;

    return { success: true, data };
  } catch {
    return { success: false, error: "No se pudo conectar con el servidor" };
  }
}
