import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PriceList, PriceListItem } from "@/entities/PriceList";
import { Product } from "@/entities/Product";
import { apiFetch, formatApiErrorMessage } from "@/services/apiConfig";
import { useCompany } from "@/useCases/useCompany";

export interface SavePriceListItemPayload {
  productId: number;
  regularPrice: number;
  negotiatedPrice: number;
  discountPercentage?: number;
  deliveryDays?: number;
  comments?: string;
}

export interface SavePriceListPayload {
  customerId?: number;
  customerName: string;
  name: string;
  paymentTermsDays?: number;
  validityMonths?: number;
  isDefault: boolean;
  isActive: boolean;
  items: SavePriceListItemPayload[];
}

interface ApiNestedProduct {
  id?: number;
  ID?: number;
  code?: string;
  Code?: string;
  name?: string;
  Name?: string;
  description?: string;
  Description?: string;
  basePrice?: number;
  price?: number;
  Price?: number;
  unit?: number;
  Unit?: number;
  packageUnit?: string;
  PackageUnit?: string;
  category?: string;
  Category?: string;
  itemType?: "PIECE" | "SERVICE";
  isService?: boolean;
  IsService?: boolean;
  taxRate?: number;
  TaxRate?: number;
  trackInventory?: boolean;
  TrackInventory?: boolean;
  stockQuantity?: number;
  initialStock?: number;
  InitialStock?: number;
  minStock?: number;
  MinStock?: number;
  createdAt?: string;
  CreatedAt?: string;
}

interface ApiPriceListItemResponse {
  id?: number;
  ID?: number;
  priceListId?: number;
  itemNumber?: number;
  productId?: number;
  product?: ApiNestedProduct;
  regularPrice?: number;
  negotiatedPrice?: number;
  discountPercentage?: number;
  deliveryDays?: number;
  comments?: string;
}

interface ApiPriceListResponse {
  id?: number;
  ID?: number;
  companyId?: number;
  customerId?: number;
  customerName?: string;
  name?: string;
  code?: string;
  paymentTermsDays?: number;
  validityMonths?: number;
  isDefault?: boolean;
  isActive?: boolean;
  items?: ApiPriceListItemResponse[];
}

function mapApiNestedProduct(api?: ApiNestedProduct): Product | undefined {
  if (!api) {
    return undefined;
  }

  const isService =
    api.isService ?? api.IsService ?? api.itemType === "SERVICE";
  const price = Number(api.basePrice ?? api.price ?? api.Price ?? 0);

  return {
    ID: api.id ?? api.ID ?? 0,
    Code: api.code ?? api.Code ?? "",
    Name: api.name ?? api.Name ?? "",
    Description: api.description ?? api.Description ?? "",
    Price: Number.isFinite(price) ? price : 0,
    Unit: api.unit ?? api.Unit ?? 1,
    PackageUnit: api.packageUnit ?? api.PackageUnit ?? (isService ? "SRV" : "UND"),
    Category: api.category ?? api.Category ?? "General",
    TaxRate: Number(api.taxRate ?? api.TaxRate ?? 19),
    IsService: isService,
    TrackInventory: isService ? false : Boolean(api.trackInventory ?? api.TrackInventory),
    InitialStock: Number(api.stockQuantity ?? api.initialStock ?? api.InitialStock ?? 0),
    MinStock: Number(api.minStock ?? api.MinStock ?? 0),
    CustomAttributes: {},
    CreatedAt: new Date(api.createdAt ?? api.CreatedAt ?? Date.now()),
  };
}

function mapApiPriceListItem(item: ApiPriceListItemResponse): PriceListItem {
  return {
    id: item.id ?? item.ID ?? 0,
    priceListId: item.priceListId ?? 0,
    itemNumber: item.itemNumber ?? 0,
    productId: item.productId ?? 0,
    product: mapApiNestedProduct(item.product),
    regularPrice: Number(item.regularPrice ?? 0),
    negotiatedPrice: Number(item.negotiatedPrice ?? 0),
    discountPercentage: Number(item.discountPercentage ?? 0),
    deliveryDays: Number(item.deliveryDays ?? 3),
    comments: item.comments ?? "",
  };
}

function mapApiPriceList(api: ApiPriceListResponse): PriceList {
  return {
    id: api.id ?? api.ID ?? 0,
    companyId: api.companyId ?? 0,
    customerId: api.customerId,
    customerName: api.customerName ?? "",
    name: api.name ?? "",
    code: api.code ?? "",
    paymentTermsDays: api.paymentTermsDays ?? 30,
    validityMonths: api.validityMonths ?? 12,
    isDefault: Boolean(api.isDefault),
    isActive: api.isActive ?? true,
    items: Array.isArray(api.items) ? api.items.map(mapApiPriceListItem) : [],
  };
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string; error?: string };
    return formatApiErrorMessage(data.message || data.error, fallback);
  } catch {
    return fallback;
  }
}

async function resolveCustomerPriceListApi(customerId: number): Promise<PriceList | null> {
  const response = await apiFetch(`/price-lists/resolve?customerId=${customerId}`);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "No se pudo consultar la lista de precios del cliente"),
    );
  }

  const data = (await response.json()) as ApiPriceListResponse;
  return mapApiPriceList(data);
}

async function fetchPriceListsApi(): Promise<PriceList[]> {
  const response = await apiFetch("/price-lists");
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "Error al cargar las listas de precios"));
  }
  const data = (await response.json()) as ApiPriceListResponse[];
  return Array.isArray(data) ? data.map(mapApiPriceList) : [];
}

async function createPriceListApi(payload: SavePriceListPayload): Promise<PriceList> {
  const response = await apiFetch("/price-lists", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "No se pudo crear la lista de precios"));
  }

  const data = (await response.json()) as ApiPriceListResponse;
  return mapApiPriceList(data);
}

async function updatePriceListApi({
  id,
  payload,
}: {
  id: number;
  payload: SavePriceListPayload;
}): Promise<PriceList> {
  const response = await apiFetch(`/price-lists/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "No se pudo actualizar la lista de precios"),
    );
  }

  const data = (await response.json()) as ApiPriceListResponse;
  return mapApiPriceList(data);
}

async function deletePriceListApi(id: number): Promise<void> {
  const response = await apiFetch(`/price-lists/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "No se pudo eliminar la lista de precios"),
    );
  }
}

export function useCustomerPriceList(customerId: number | null) {
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  const query = useQuery({
    queryKey: ["price-list-resolve", activeCompanyId, customerId],
    queryFn: () => resolveCustomerPriceListApi(customerId!),
    enabled: Boolean(activeCompanyId) && Boolean(customerId && customerId > 0),
  });

  return {
    priceList: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
  };
}

export function usePriceLists() {
  const queryClient = useQueryClient();
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  const query = useQuery({
    queryKey: ["price-lists", activeCompanyId],
    queryFn: fetchPriceListsApi,
    enabled: Boolean(activeCompanyId),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["price-lists"] }),
      queryClient.invalidateQueries({ queryKey: ["price-list-resolve"] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: createPriceListApi,
    onSuccess: invalidateAll,
  });

  const updateMutation = useMutation({
    mutationFn: updatePriceListApi,
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: deletePriceListApi,
    onSuccess: invalidateAll,
  });

  const createPriceList = async (payload: SavePriceListPayload) => {
    try {
      await createMutation.mutateAsync(payload);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const updatePriceList = async (id: number, payload: SavePriceListPayload) => {
    try {
      await updateMutation.mutateAsync({ id, payload });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const deletePriceList = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  return {
    priceLists: query.data ?? [],
    isLoading:
      query.isLoading ||
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending,
    error: query.error ? (query.error as Error).message : null,
    createPriceList,
    updatePriceList,
    deletePriceList,
  };
}
