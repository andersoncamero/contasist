export interface CompanyModules {
  inventory: boolean;
  quotations: boolean;
  proposals: boolean;
  priceLists: boolean;
  invoicing: boolean;
  accounting: boolean;
}

export const DEFAULT_COMPANY_MODULES: CompanyModules = {
  inventory: true,
  quotations: true,
  proposals: false,
  priceLists: false,
  invoicing: false,
  accounting: true,
};

export interface Company {
  id: number;
  ownerId?: number;
  name: string;
  nit: string;
  economicActivity: string;
  email: string;
  phone: string;
  address: string;
  website?: string;
  logo?: string;
  pdfHeaderImage?: string;
  pdfShowBorder: boolean;
  defaultTaxRate: number;
  enabledModules: CompanyModules;
  status: string;
  createdAt?: string;
}

export interface CreateCompanyPayload {
  name: string;
  nit: string;
  economicActivity?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  defaultTaxRate?: number;
  enabledModules?: CompanyModules;
}

export interface UpdateCompanyPayload {
  name?: string;
  nit?: string;
  economicActivity?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  pdfHeaderImage?: string;
  pdfShowBorder?: boolean;
  defaultTaxRate?: number;
  enabledModules?: CompanyModules;
}

export interface CompanyNITLookupResult {
  found: boolean;
  nit: string;
  baseNit: string;
  verificationDigit: string;
  name: string;
  economicActivity: string;
  ciiuCode: string;
  ciiuDescription: string;
  status: string;
  chamberOfCommerce: string;
  legalOrganization: string;
  legalRepresentative?: string;
  personType?: "natural" | "juridica";
  suggestedModules: CompanyModules;
}
