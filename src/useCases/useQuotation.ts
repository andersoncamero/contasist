import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Quotation } from "@/entities/Quotation";
import { QuotationItem } from "@/entities/QuotationItem";
import { apiFetch, formatApiErrorMessage } from "@/services/apiConfig";
import { useCompany } from "@/useCases/useCompany";

// Tipos de API
interface ApiQuotationProduct {
  name?: string;
  Name?: string;
  description?: string;
  Description?: string;
  taxRate?: number;
  TaxRate?: number;
}

interface ApiQuotationItemResponse {
  id?: number;
  ID?: number;
  productId?: number;
  ProductID?: number;
  product?: ApiQuotationProduct;
  Product?: ApiQuotationProduct;
  quantity?: number;
  Quantity?: number;
  unitPrice?: number;
  UnitPrice?: number;
  discount?: number;
  Discount?: number;
  taxRate?: number;
  TaxRate?: number;
  taxAmount?: number;
  TaxAmount?: number;
  subtotal?: number;
  Subtotal?: number;
}

interface ApiQuotationResponse {
  id?: number;
  ID?: number;
  number?: string;
  Number?: string;
  clientId?: number;
  ClientID?: number;
  client?: {
    name?: string;
    Name?: string;
    company?: string;
    Company?: string;
  };
  Client?: {
    name?: string;
    Name?: string;
    company?: string;
    Company?: string;
  };
  items?: ApiQuotationItemResponse[];
  Items?: ApiQuotationItemResponse[];
  subtotal?: number;
  Subtotal?: number;
  taxRate?: number;
  TaxRate?: number;
  taxAmount?: number;
  TaxAmount?: number;
  total?: number;
  Total?: number;
  status?: "draft" | "sent" | "approved" | "rejected";
  Status?: "draft" | "sent" | "approved" | "rejected";
  note?: string;
  Note?: string;
  introductionText?: string;
  IntroductionText?: string;
  scopeDetails?: string;
  ScopeDetails?: string;
  paymentTerms?: string;
  PaymentTerms?: string;
  warrantyInfo?: string;
  WarrantyInfo?: string;
  validUntil?: string;
  ValidUntil?: string;
  createdAt?: string;
  CreatedAt?: string;
  updatedAt?: string;
  UpdatedAt?: string;
}

// Mappers
const mapApiQuotationItem = (item: ApiQuotationItemResponse): QuotationItem => {
  const product = item.product ?? item.Product;
  const subtotal = item.subtotal ?? item.Subtotal ?? 0;
  const taxRate = item.taxRate ?? item.TaxRate ?? product?.taxRate ?? product?.TaxRate ?? 0;
  const taxAmount = item.taxAmount ?? item.TaxAmount ?? Math.round((subtotal * taxRate) / 100);

  return {
    ID: item.id ?? item.ID,
    ProductID: item.productId ?? item.ProductID ?? 0,
    ProductName: product?.name ?? product?.Name ?? "",
    Description: product?.description ?? product?.Description ?? "",
    Quantity: item.quantity ?? item.Quantity ?? 0,
    UnitPrice: item.unitPrice ?? item.UnitPrice ?? 0,
    Discount: item.discount ?? item.Discount ?? 0,
    TaxRate: taxRate,
    TaxAmount: taxAmount,
    Subtotal: subtotal,
  };
};

const mapApiQuotation = (apiQuotation: ApiQuotationResponse): Quotation => {
  const client = apiQuotation.client ?? apiQuotation.Client;
  const rawItems = apiQuotation.items ?? apiQuotation.Items ?? [];

  return {
    ID: apiQuotation.id ?? apiQuotation.ID,
    Number: apiQuotation.number ?? apiQuotation.Number ?? "",
    ClientID: apiQuotation.clientId ?? apiQuotation.ClientID ?? 0,
    ClientName:
      client?.company ||
      client?.Company ||
      client?.name ||
      client?.Name ||
      "",
    Items: rawItems.map(mapApiQuotationItem),
    Subtotal: apiQuotation.subtotal ?? apiQuotation.Subtotal ?? 0,
    TaxRate: apiQuotation.taxRate ?? apiQuotation.TaxRate ?? 0,
    TaxAmount: apiQuotation.taxAmount ?? apiQuotation.TaxAmount ?? 0,
    Total: apiQuotation.total ?? apiQuotation.Total ?? 0,
    Status: apiQuotation.status ?? apiQuotation.Status ?? "draft",
    Note: apiQuotation.note ?? apiQuotation.Note,
    IntroductionText:
      apiQuotation.introductionText ?? apiQuotation.IntroductionText,
    ScopeDetails: apiQuotation.scopeDetails ?? apiQuotation.ScopeDetails,
    PaymentTerms: apiQuotation.paymentTerms ?? apiQuotation.PaymentTerms,
    WarrantyInfo: apiQuotation.warrantyInfo ?? apiQuotation.WarrantyInfo,
    ValidUntil: new Date(apiQuotation.validUntil ?? apiQuotation.ValidUntil ?? Date.now()),
    CreatedAt: new Date(apiQuotation.createdAt ?? apiQuotation.CreatedAt ?? Date.now()),
    UpdatedAt: new Date(apiQuotation.updatedAt ?? apiQuotation.UpdatedAt ?? Date.now()),
  };
};

const mapQuotationToApi = (quotation: Partial<Quotation>) => ({
  Number: quotation.Number,
  ClientID: quotation.ClientID,
  items: quotation.Items?.map((item) => ({
    ProductID: item.ProductID,
    Quantity: Math.round(item.Quantity),
    UnitPrice: Math.round(item.UnitPrice),
    Discount: Math.round(item.Discount),
    TaxRate: item.TaxRate,
    TaxAmount: Math.round(item.TaxAmount * 100) / 100,
    Subtotal: Math.round(item.Subtotal),
  })),
  Subtotal: quotation.Subtotal !== undefined ? Math.round(quotation.Subtotal) : undefined,
  TaxRate: quotation.TaxRate !== undefined ? Math.round(quotation.TaxRate) : undefined,
  TaxAmount: quotation.TaxAmount !== undefined ? Math.round(quotation.TaxAmount) : undefined,
  Total: quotation.Total !== undefined ? Math.round(quotation.Total) : undefined,
  Status: quotation.Status,
  Note: quotation.Note,
  IntroductionText: quotation.IntroductionText,
  ScopeDetails: quotation.ScopeDetails,
  PaymentTerms: quotation.PaymentTerms,
  WarrantyInfo: quotation.WarrantyInfo,
  ValidUntil: quotation.ValidUntil?.toISOString(),
});

// Funciones API
const fetchQuotationsApi = async (): Promise<Quotation[]> => {
  const response = await apiFetch('/quotations');
  if (!response.ok) throw new Error('Error al obtener cotizaciones');
  const data: ApiQuotationResponse[] = await response.json();
  return data.map(mapApiQuotation);
};

const fetchQuotationByIdApi = async (id: string): Promise<Quotation> => {
  const response = await apiFetch(`/quotations/${id}`);
  if (!response.ok) {
    if (response.status === 404) throw new Error('Cotización no encontrada');
    throw new Error('Error al obtener la cotización');
  }
  const data: ApiQuotationResponse = await response.json();
  return mapApiQuotation(data);
};

const addQuotationApi = async (quotationData: Omit<Quotation, "ID" | "CreatedAt" | "UpdatedAt">) => {
  const response = await apiFetch('/quotations', {
    method: 'POST',
    body: JSON.stringify(mapQuotationToApi(quotationData)),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, 'Error al crear cotización'));
  }

  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

const updateQuotationApi = async ({ id, data }: { id: string; data: Partial<Quotation> }) => {
  const response = await apiFetch(`/quotations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(mapQuotationToApi(data)),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, 'Error al actualizar cotización'));
  }

  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

const deleteQuotationApi = async (id: string) => {
  const response = await apiFetch(`/quotations/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, 'Error al eliminar cotización'));
  }

  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

const updateQuotationStatusApi = async ({ id, status }: { id: number; status: Quotation["Status"] }) => {
  const response = await apiFetch(`/quotations/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, 'Error al actualizar estado'));
  }

  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

export const useQuotationById = (id: string | undefined) => {
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  return useQuery({
    queryKey: ["quotations", id, activeCompanyId],
    queryFn: () => fetchQuotationByIdApi(id!),
    enabled: Boolean(id) && Boolean(activeCompanyId),
  });
};

export const useQuotation = () => {
  const queryClient = useQueryClient();
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  const query = useQuery({
    queryKey: ["quotations", activeCompanyId],
    queryFn: fetchQuotationsApi,
    enabled: Boolean(activeCompanyId),
  });

  const addMutation = useMutation({
    mutationFn: addQuotationApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateQuotationApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteQuotationApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: updateQuotationStatusApi,
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["quotations"] }),
        queryClient.invalidateQueries({ queryKey: ["quotations", String(variables.id)] })
      ]);
    },
  });


  // Facade
  const addQuotation = async (quotationData: Omit<Quotation, "ID" | "CreatedAt" | "UpdatedAt">) => {
    try {
      const response = await addMutation.mutateAsync(quotationData);
      return { success: true, id: response.id };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const updateQuotation = async (id: string, quotationData: Partial<Quotation>) => {
    try {
      await updateMutation.mutateAsync({ id, data: quotationData });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const deleteQuotation = async (id: string | number) => {
    try {
      await deleteMutation.mutateAsync(id.toString());
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const updateQuotationStatus = async (id: number, status: Quotation["Status"]) => {
    try {
      await statusMutation.mutateAsync({ id, status });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  return {
    quotations: query.data || [],
    isLoading: query.isLoading || addMutation.isPending || updateMutation.isPending || deleteMutation.isPending || statusMutation.isPending,
    error: query.error ? (query.error as Error).message : null,
    fetchQuotations: async () => { await query.refetch(); },
    addQuotation,
    updateQuotation,
    deleteQuotation,
    updateQuotationStatus,
  };
};