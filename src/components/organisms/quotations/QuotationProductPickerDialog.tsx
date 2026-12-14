import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Package, Plus, Search, Tag, Wrench } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/molecules/Dialog";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Input } from "@/components/atoms/Input";
import { PriceList, PriceListItem } from "@/entities/PriceList";
import { Product } from "@/entities/Product";
import { cn, formatCurrency } from "@/lib/utils";

export interface SelectedCatalogProduct {
  product: Product;
  unitPrice: number;
  source: "price_list" | "catalog";
  priceListName?: string;
}

interface QuotationProductPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  priceList: PriceList | null;
  isLoadingPriceList: boolean;
  clientName?: string;
  addedProductIds: Set<number>;
  onSelectItem: (selection: SelectedCatalogProduct) => void;
}

type ViewMode = "price_list" | "catalog";
type TypeFilter = "all" | "products" | "services";

interface ResolvedPriceListEntry {
  item: PriceListItem;
  product: Product;
}

function matchesSearchAndType(
  product: Product,
  searchTerm: string,
  typeFilter: TypeFilter,
): boolean {
  if (typeFilter === "products" && product.IsService) {
    return false;
  }
  if (typeFilter === "services" && !product.IsService) {
    return false;
  }

  if (!searchTerm) {
    return true;
  }

  const normalized = searchTerm.toLowerCase();
  return (
    product.Name.toLowerCase().includes(normalized) ||
    product.Code.toLowerCase().includes(normalized) ||
    product.Category.toLowerCase().includes(normalized) ||
    product.Description.toLowerCase().includes(normalized)
  );
}

export function QuotationProductPickerDialog({
  open,
  onOpenChange,
  products,
  priceList,
  isLoadingPriceList,
  clientName,
  addedProductIds,
  onSelectItem,
}: QuotationProductPickerDialogProps) {
  const hasPriceList = Boolean(priceList && priceList.items.length > 0);
  const [viewMode, setViewMode] = useState<ViewMode>(hasPriceList ? "price_list" : "catalog");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  useEffect(() => {
    if (open) {
      setViewMode(hasPriceList ? "price_list" : "catalog");
      setSearch("");
      setTypeFilter("all");
    }
  }, [open, hasPriceList, priceList?.id]);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.ID, product])),
    [products],
  );

  const trimmedSearch = search.trim();

  const resolvedPriceListEntries = useMemo<ResolvedPriceListEntry[]>(() => {
    if (!priceList) {
      return [];
    }

    return priceList.items
      .map((item) => {
        const resolvedProduct = productsById.get(item.productId) ?? item.product;
        if (!resolvedProduct) {
          return null;
        }
        return { item, product: resolvedProduct };
      })
      .filter((entry): entry is ResolvedPriceListEntry => entry !== null)
      .filter((entry) => matchesSearchAndType(entry.product, trimmedSearch, typeFilter));
  }, [priceList, productsById, trimmedSearch, typeFilter]);

  const filteredCatalogProducts = useMemo(
    () => products.filter((product) => matchesSearchAndType(product, trimmedSearch, typeFilter)),
    [products, trimmedSearch, typeFilter],
  );

  const isPriceListView = viewMode === "price_list" && hasPriceList && priceList !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-2xl max-h-[88vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Agregar producto o servicio</DialogTitle>
        </DialogHeader>

        {isLoadingPriceList ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Consultando lista de precios del cliente...</span>
          </div>
        ) : hasPriceList && priceList ? (
          isPriceListView ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-secondary/40 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2 text-sm min-w-0">
                <Tag className="h-4 w-4 text-primary shrink-0" />
                <span className="text-muted-foreground">Lista de precios:</span>
                <span className="font-semibold text-foreground">{priceList.name}</span>
                {priceList.code ? (
                  <Badge variant="secondary" className="font-mono text-xs">
                    {priceList.code}
                  </Badge>
                ) : null}
                {priceList.customerId && clientName ? (
                  <span className="text-xs text-muted-foreground">
                    · Asignada a {clientName}
                  </span>
                ) : priceList.isDefault ? (
                  <span className="text-xs text-muted-foreground">· Lista predeterminada</span>
                ) : null}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setViewMode("catalog")}
              >
                Ver catálogo general
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-sm text-foreground">
                <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium">Mostrando catálogo general</span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setViewMode("price_list")}
              >
                Volver a lista de precios
              </Button>
            </div>
          )
        ) : (
          <p className="text-xs text-muted-foreground">
            {clientName
              ? `Mostrando catálogo general · ${clientName} no tiene lista de precios asociada`
              : "Mostrando catálogo general"}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre, código o categoría..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="inline-flex rounded-xl border border-border bg-muted/30 p-1 self-start">
            {(
              [
                { value: "all", label: "Todos" },
                { value: "products", label: "Productos" },
                { value: "services", label: "Servicios" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTypeFilter(option.value)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors",
                  typeFilter === option.value
                    ? "bg-card text-primary shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto -mx-1 px-1 py-0.5 space-y-2 min-h-[220px]">
          {isPriceListView ? (
            resolvedPriceListEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-border rounded-xl">
                <Tag className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm font-medium text-foreground">No se encontraron ítems</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Prueba otro término de búsqueda o cambia al catálogo general.
                </p>
              </div>
            ) : (
              resolvedPriceListEntries.map(({ item, product }) => {
                const isAdded = addedProductIds.has(product.ID);
                const hasDiscount = item.regularPrice > item.negotiatedPrice;
                const discountPercent =
                  item.discountPercentage > 0
                    ? Math.round(item.discountPercentage)
                    : hasDiscount && item.regularPrice > 0
                      ? Math.round(
                          ((item.regularPrice - item.negotiatedPrice) / item.regularPrice) * 100,
                        )
                      : 0;

                return (
                  <div
                    key={item.id || product.ID}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm text-foreground">
                          {product.Name}
                        </span>
                        {product.Code ? (
                          <Badge variant="secondary" className="font-mono text-[11px]">
                            {product.Code}
                          </Badge>
                        ) : null}
                        <Badge variant="outline" className="text-[11px] gap-1">
                          {product.IsService ? (
                            <Wrench className="h-3 w-3" />
                          ) : (
                            <Package className="h-3 w-3" />
                          )}
                          {product.IsService ? "Servicio" : "Producto"}
                        </Badge>
                        {product.Category ? (
                          <Badge variant="outline" className="text-[11px]">
                            {product.Category}
                          </Badge>
                        ) : null}
                      </div>
                      {product.Description ? (
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {product.Description}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span>IVA {product.TaxRate ?? 0}%</span>
                        {item.comments ? <span>· {item.comments}</span> : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="font-bold text-primary tabular-nums">
                          {formatCurrency(item.negotiatedPrice)}
                        </p>
                        {hasDiscount ? (
                          <div className="flex items-center sm:justify-end gap-1.5 text-[11px]">
                            <span className="line-through text-muted-foreground tabular-nums">
                              {formatCurrency(item.regularPrice)}
                            </span>
                            {discountPercent > 0 ? (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                -{discountPercent}%
                              </Badge>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isAdded ? (
                          <Badge variant="secondary" className="text-[11px] gap-1">
                            <Check className="h-3 w-3" />
                            Agregado
                          </Badge>
                        ) : null}
                        <Button
                          type="button"
                          size="sm"
                          variant={isAdded ? "secondary" : "default"}
                          onClick={() =>
                            onSelectItem({
                              product,
                              unitPrice: item.negotiatedPrice,
                              source: "price_list",
                              priceListName: priceList?.name,
                            })
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {isAdded ? "+1" : "Agregar"}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : filteredCatalogProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-border rounded-xl">
              <Package className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm font-medium text-foreground">No se encontraron ítems</p>
              <p className="text-xs text-muted-foreground mt-1">
                Intenta con otro término o crea un nuevo producto/servicio en el Catálogo.
              </p>
            </div>
          ) : (
            filteredCatalogProducts.map((product) => {
              const isAdded = addedProductIds.has(product.ID);

              return (
                <div
                  key={product.ID}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 hover:border-primary/40 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-sm text-foreground">{product.Name}</span>
                      {product.Code ? (
                        <Badge variant="secondary" className="font-mono text-[11px]">
                          {product.Code}
                        </Badge>
                      ) : null}
                      <Badge variant="outline" className="text-[11px] gap-1">
                        {product.IsService ? (
                          <Wrench className="h-3 w-3" />
                        ) : (
                          <Package className="h-3 w-3" />
                        )}
                        {product.IsService ? "Servicio" : "Producto"}
                      </Badge>
                      {product.Category ? (
                        <Badge variant="outline" className="text-[11px]">
                          {product.Category}
                        </Badge>
                      ) : null}
                    </div>
                    {product.Description ? (
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {product.Description}
                      </p>
                    ) : null}
                    <p className="text-[11px] text-muted-foreground">
                      IVA {product.TaxRate ?? 0}%
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <p className="font-bold text-foreground tabular-nums">
                      {formatCurrency(product.Price)}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {isAdded ? (
                        <Badge variant="secondary" className="text-[11px] gap-1">
                          <Check className="h-3 w-3" />
                          Agregado
                        </Badge>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant={isAdded ? "secondary" : "default"}
                        onClick={() =>
                          onSelectItem({
                            product,
                            unitPrice: product.Price,
                            source: "catalog",
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isAdded ? "+1" : "Agregar"}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter className="flex-row items-center justify-between sm:justify-between border-t border-border pt-3">
          <span className="text-xs text-muted-foreground">
            {addedProductIds.size} ítem(s) en la cotización
          </span>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Listo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
