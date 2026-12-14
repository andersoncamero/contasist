import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { InventoryMovement, MovementType } from "@/entities/InventoryMovement";
import { Product } from "@/entities/Product";
import { apiFetch, formatApiErrorMessage } from "@/services/apiConfig";
import { useCompany } from "@/useCases/useCompany";

type NewInventoryMovementPayload = Omit<InventoryMovement, "id" | "createdAt">;

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string; error?: string };
    return formatApiErrorMessage(data.message || data.error, fallback);
  } catch {
    return fallback;
  }
}

async function fetchInventoryMovementsApi(): Promise<InventoryMovement[]> {
  const response = await apiFetch("/inventory/movements");
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "Error al cargar movimientos de inventario"));
  }
  const data = (await response.json()) as InventoryMovement[];
  return Array.isArray(data) ? data : [];
}

async function addInventoryMovementApi(
  movement: NewInventoryMovementPayload,
): Promise<InventoryMovement> {
  const response = await apiFetch("/inventory/movements", {
    method: "POST",
    body: JSON.stringify(movement),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "No se pudo registrar el movimiento"));
  }

  return (await response.json()) as InventoryMovement;
}

async function deleteInventoryMovementApi(id: string): Promise<void> {
  const response = await apiFetch(`/inventory/movements/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "No se pudo eliminar el movimiento"));
  }
}

export const useInventory = () => {
  const queryClient = useQueryClient();
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  const query = useQuery({
    queryKey: ["inventory-movements", activeCompanyId],
    queryFn: fetchInventoryMovementsApi,
    enabled: Boolean(activeCompanyId),
  });

  const addMutation = useMutation({
    mutationFn: addInventoryMovementApi,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory-movements"] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteInventoryMovementApi,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory-movements"] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
    },
  });

  const movements = useMemo(() => query.data ?? [], [query.data]);

  const addMovement = async (movement: NewInventoryMovementPayload) => {
    try {
      const created = await addMutation.mutateAsync(movement);
      return { success: true, movement: created };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const deleteMovement = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const getProductStock = useCallback(
    (product: Product) => {
      const productId = String(product.ID);
      const inOutBalance = movements
        .filter((m) => String(m.productId) === productId)
        .reduce((acc, current) => {
          if (current.type === MovementType.ENTRADA) {
            return acc + current.quantity;
          }
          if (current.type === MovementType.SALIDA) {
            return acc - current.quantity;
          }
          return acc;
        }, 0);

      return (product.InitialStock || 0) + inOutBalance;
    },
    [movements],
  );

  const getMovementsByProduct = useCallback(
    (productId: string | number) => {
      const targetId = String(productId);
      return movements
        .filter((m) => String(m.productId) === targetId)
        .sort((a, b) => {
          const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
          if (dateDiff !== 0) {
            return dateDiff;
          }
          return Number(a.id) - Number(b.id);
        });
    },
    [movements],
  );

  return {
    movements,
    addMovement,
    deleteMovement,
    getProductStock,
    getMovementsByProduct,
    isLoading: query.isLoading || addMutation.isPending || deleteMutation.isPending,
    error: query.error ? (query.error as Error).message : null,
  };
};
