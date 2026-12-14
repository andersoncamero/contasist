import { useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, Package } from "lucide-react";
import { toast } from "sonner";
import { MainLayout } from "@/templates/MainLayout";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ProductDialog } from "@/components/organisms/products/ProductDialog";
import { formatCurrency, cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/molecules/AlertDialog";
import { Product } from "@/entities/Product";
import { useProduct } from "@/useCases/useProduct";

type TypeFilter = "all" | "products" | "services";

const UNIT_LABELS: Record<string, string> = {
  SRV: "servicio",
  HR: "hora",
  DIA: "día",
  VIS: "visita",
  PROY: "proyecto",
  MES: "mes",
  UND: "unidad",
  CAJA: "caja",
  PAR: "par",
  KG: "kg",
  L: "litro",
  M: "metro",
  PAQ: "paquete",
};

function formatUnitLabel(unit?: string, isService?: boolean): string {
  const normalized = unit?.trim().toUpperCase();
  if (normalized && UNIT_LABELS[normalized]) {
    return UNIT_LABELS[normalized];
  }

  return isService ? "servicio" : "unidad";
}

export default function Products() {
  const {
    products,
    addProduct,
    deleteProduct,
    updateProduct,
    isLoading,
  } = useProduct();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const existingCategories = useMemo(() => {
    const unique = new Set<string>();
    products.forEach((product) => {
      const cat = product.Category?.trim();
      if (cat && cat !== "General") {
        unique.add(cat);
      }
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = products.filter((product) => {
    if (typeFilter === "products" && product.IsService) {
      return false;
    }

    if (typeFilter === "services" && !product.IsService) {
      return false;
    }

    const query = search.toLowerCase();
    if (!query) {
      return true;
    }

    const attrMatch = product.CustomAttributes
      ? Object.entries(product.CustomAttributes).some(
          ([key, val]) =>
            key.toLowerCase().includes(query) || val.toLowerCase().includes(query),
        )
      : false;

    return (
      product.Name.toLowerCase().includes(query) ||
      product.Code.toLowerCase().includes(query) ||
      product.Category.toLowerCase().includes(query) ||
      attrMatch
    );
  });

  const handleSave = async (data: Omit<Product, "ID" | "CreatedAt">) => {
    if (editingProduct) {
      const result = await updateProduct(editingProduct.ID, data);
      if (result.success) {
        toast.success("Ítem actualizado exitosamente");
      } else {
        toast.error(result.error || "Error al actualizar ítem");
      }
    } else {
      const result = await addProduct(data);
      if (result.success) {
        toast.success(
          data.IsService
            ? "Servicio creado exitosamente"
            : "Producto creado exitosamente",
        );
      } else {
        toast.error(result.error || "Error al crear ítem");
      }
    }

    setDialogOpen(false);
    setEditingProduct(null);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) {
      return;
    }

    const result = await deleteProduct(deleteId);
    if (result.success) {
      toast.success("Ítem eliminado exitosamente");
    } else {
      toast.error(result.error || "Error al eliminar ítem");
    }

    setDeleteId(null);
  };

  return (
    <MainLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Catálogo</h1>
          <p className="page-subtitle">
            Productos y servicios disponibles
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} disabled={isLoading}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Ítem
        </Button>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, código, categoría o especificación..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="inline-flex rounded-lg border border-border bg-card p-1 self-start">
          {(
            [
              { key: "all", label: "Todos" },
              { key: "products", label: "Productos" },
              { key: "services", label: "Servicios" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTypeFilter(tab.key)}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-md transition-colors",
                typeFilter === tab.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-2 border-border bg-card rounded-lg overflow-hidden">
        <div className="table-header rounded-t-lg hidden md:flex gap-4">
          <div className="flex-1 text-left">Producto / Servicio</div>
          <div className="flex-1 text-left">Descripción</div>
          <div className="w-[140px] text-right">Precio</div>
          <div className="w-[110px] text-center">Tipo</div>
          <div className="w-[100px] text-right">Acciones</div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Package className="h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">No hay ítems en el catálogo</p>
            <p className="text-muted-foreground">
              Agrega productos o servicios a tu catálogo
            </p>
          </div>
        ) : (
          <div className="divide-y-2 divide-border">
            {filteredProducts.map((product) => {
              const attributeEntries = Object.entries(product.CustomAttributes || {}).slice(0, 3);
              const unitLabel = formatUnitLabel(product.PackageUnit, product.IsService);

              return (
                <div
                  key={product.ID}
                  className="p-4 transition-colors hover:bg-accent/40"
                >
                  {/* Layout móvil */}
                  <div className="md:hidden space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">{product.Name}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.Code ? `${product.Code} · ` : ""}
                          {product.Category}
                        </p>
                      </div>
                      <span className="shrink-0 border border-border px-2 py-1 text-xs font-bold uppercase rounded-lg">
                        {product.IsService ? "Servicio" : "Producto"}
                      </span>
                    </div>
                    {product.Description ? (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {product.Description}
                      </p>
                    ) : null}
                    {attributeEntries.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {attributeEntries.map(([key, val]) => (
                          <Badge key={key} variant="secondary" className="text-[11px]">
                            {key}: {val}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono font-bold">
                          {formatCurrency(product.Price)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          por {unitLabel}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEdit(product)}
                          disabled={isLoading}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setDeleteId(product.ID)}
                          disabled={isLoading}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Layout desktop */}
                  <div className="hidden md:flex gap-4 items-center">
                    <div className="flex-1 text-left space-y-1">
                      <p className="font-bold">{product.Name}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.Code ? `${product.Code} · ` : ""}
                        {product.Category}
                      </p>
                      {attributeEntries.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {attributeEntries.map(([key, val]) => (
                            <Badge key={key} variant="secondary" className="text-[11px]">
                              {key}: {val}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {product.Description || "—"}
                      </p>
                    </div>
                    <div className="w-[140px] text-right">
                      <p className="font-bold">
                        {formatCurrency(product.Price)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        por {unitLabel}
                      </p>
                    </div>
                    <div className="w-[110px] text-center">
                      <span className="inline-block border border-border px-2 py-1 text-xs font-bold uppercase rounded-lg">
                        {product.IsService ? "Servicio" : "Producto"}
                      </span>
                    </div>
                    <div className="w-[100px] flex gap-2 justify-end">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEdit(product)}
                        disabled={isLoading}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleteId(product.ID)}
                        disabled={isLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProductDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingProduct(null);
        }}
        product={editingProduct}
        existingCategories={existingCategories}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar ítem?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El ítem será eliminado permanentemente del catálogo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
