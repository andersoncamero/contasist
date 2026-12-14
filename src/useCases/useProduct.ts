import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Product } from "@/entities/Product";
import { apiFetch, formatApiErrorMessage } from "@/services/apiConfig";
import { useCompany } from "@/useCases/useCompany";

const DEFAULT_PRODUCT_UNIT = "UND";
const DEFAULT_SERVICE_UNIT = "SRV";
const DEFAULT_CATEGORY = "General";
const DEFAULT_TAX_RATE = 19;

interface ApiProductResponse {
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
  customAttributes?: string | Record<string, string>;
  CustomAttributes?: Record<string, string>;
  createdAt?: string;
  CreatedAt?: string;
}

function parseCustomAttributes(
  raw?: string | Record<string, string>,
): Record<string, string> {
  if (!raw) {
    return {};
  }

  if (typeof raw === "object") {
    const clean: Record<string, string> = {};
    Object.entries(raw).forEach(([key, val]) => {
      if (key.trim()) {
        clean[key.trim()] = String(val ?? "");
      }
    });
    return clean;
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const clean: Record<string, string> = {};
    Object.entries(parsed).forEach(([key, val]) => {
      if (key.trim()) {
        clean[key.trim()] = String(val ?? "");
      }
    });
    return clean;
  } catch {
    return {};
  }
}

const mapApiProduct = (apiProduct: ApiProductResponse): Product => {
  const isService = Boolean(
    apiProduct.isService ??
      apiProduct.IsService ??
      (apiProduct.itemType === "SERVICE"),
  );
  const resolvedPrice =
    apiProduct.basePrice ?? apiProduct.price ?? apiProduct.Price ?? 0;

  return {
    ID: apiProduct.id ?? apiProduct.ID ?? 0,
    Code: apiProduct.code ?? apiProduct.Code ?? "",
    Name: apiProduct.name ?? apiProduct.Name ?? "",
    Description: apiProduct.description ?? apiProduct.Description ?? "",
    Category: apiProduct.category ?? apiProduct.Category ?? DEFAULT_CATEGORY,
    Unit: apiProduct.unit ?? apiProduct.Unit ?? 1,
    PackageUnit:
      apiProduct.packageUnit ??
      apiProduct.PackageUnit ??
      (isService ? DEFAULT_SERVICE_UNIT : DEFAULT_PRODUCT_UNIT),
    Price: resolvedPrice,
    IsService: isService,
    TaxRate: apiProduct.taxRate ?? apiProduct.TaxRate ?? DEFAULT_TAX_RATE,
    TrackInventory: Boolean(
      apiProduct.trackInventory ?? apiProduct.TrackInventory ?? false,
    ),
    InitialStock:
      apiProduct.stockQuantity ??
      apiProduct.initialStock ??
      apiProduct.InitialStock ??
      0,
    MinStock: apiProduct.minStock ?? apiProduct.MinStock ?? 0,
    CustomAttributes: parseCustomAttributes(
      apiProduct.customAttributes ?? apiProduct.CustomAttributes,
    ),
    CreatedAt: new Date(
      apiProduct.createdAt ?? apiProduct.CreatedAt ?? Date.now(),
    ),
  };
};

function serializeProductPayload(product: Partial<Product>) {
  const isService = Boolean(product.IsService);
  const price = Number(product.Price ?? 0);
  const trackInventory = isService ? false : Boolean(product.TrackInventory);

  return {
    code: product.Code?.trim() || "",
    name: product.Name?.trim() || "",
    description: product.Description?.trim() || "",
    basePrice: price,
    price: Math.max(0, Math.round(price)),
    unit: product.Unit ?? 1,
    packageUnit:
      product.PackageUnit?.trim() ||
      (isService ? DEFAULT_SERVICE_UNIT : DEFAULT_PRODUCT_UNIT),
    itemType: isService ? "SERVICE" : "PIECE",
    isService,
    category: product.Category?.trim() || DEFAULT_CATEGORY,
    taxRate: product.TaxRate ?? DEFAULT_TAX_RATE,
    trackInventory,
    stockQuantity: isService ? 0 : (product.InitialStock ?? 0),
    minStock: isService ? 0 : (product.MinStock ?? 0),
    customAttributes: JSON.stringify(product.CustomAttributes ?? {}),
  };
}

const fetchProductsApi = async (): Promise<Product[]> => {
  const response = await apiFetch("/products");
  if (!response.ok) throw new Error("Error al obtener productos");
  const data: ApiProductResponse[] = await response.json();
  return Array.isArray(data) ? data.map(mapApiProduct) : [];
};

const addProductApi = async (product: Omit<Product, "ID" | "CreatedAt">) => {
  const response = await apiFetch("/products", {
    method: "POST",
    body: JSON.stringify(serializeProductPayload(product)),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, "Error al crear ítem"));
  }

  return response.json();
};

const updateProductApi = async ({ id, data }: { id: number; data: Partial<Product> }) => {
  const response = await apiFetch(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(serializeProductPayload(data)),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, "Error al actualizar ítem"));
  }

  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

const deleteProductApi = async (id: number) => {
  const response = await apiFetch(`/products/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, "Error al eliminar ítem"));
  }

  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

export const useProduct = () => {
  const queryClient = useQueryClient();
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  const query = useQuery({
    queryKey: ["products", activeCompanyId],
    queryFn: fetchProductsApi,
    enabled: Boolean(activeCompanyId),
  });

  const addMutation = useMutation({
    mutationFn: addProductApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateProductApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProductApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const addProduct = async (product: Omit<Product, "ID" | "CreatedAt">) => {
    try {
      await addMutation.mutateAsync(product);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const updateProduct = async (id: number, data: Partial<Product>) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const deleteProduct = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  return {
    products: query.data || [],
    isLoading:
      query.isLoading ||
      addMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending,
    error: query.error ? (query.error as Error).message : null,
    fetchProducts: async () => {
      await query.refetch();
    },
    addProduct,
    updateProduct,
    deleteProduct,
  };
};
