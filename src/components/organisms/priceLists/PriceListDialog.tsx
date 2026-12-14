import { useEffect, useMemo, useState } from "react";
import { Package, Plus, Trash2, Wrench } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/molecules/Dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/molecules/Select";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Label } from "@/components/atoms/Label";
import { Switch } from "@/components/atoms/Switch";
import { Client } from "@/entities/Client";
import { PriceList } from "@/entities/PriceList";
import { Product } from "@/entities/Product";
import { formatCurrency } from "@/lib/utils";
import { SavePriceListPayload } from "@/useCases/usePriceList";

const NO_CLIENT_VALUE = "__none__";

interface EditablePriceListItem {
  productId: number;
  productName: string;
  productCode: string;
  isService: boolean;
  regularPrice: number;
  negotiatedPrice: number;
  discountPercentage: number;
  comments: string;
}

interface PriceListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  priceList: PriceList | null;
  clients: Client[];
  products: Product[];
  isSaving: boolean;
  onSave: (payload: SavePriceListPayload) => Promise<void>;
}

function parsePositiveInt(raw: string, fallback: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.round(parsed);
}

function parseNonNegativeNumber(raw: string, max?: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  if (max !== undefined && parsed > max) {
    return max;
  }
  return parsed;
}

export function PriceListDialog({
  open,
  onOpenChange,
  priceList,
  clients,
  products,
  isSaving,
  onSave,
}: PriceListDialogProps) {
  const [name, setName] = useState("");
  const [customerId, setCustomerId] = useState<string>(NO_CLIENT_VALUE);
  const [paymentTermsDays, setPaymentTermsDays] = useState("30");
  const [validityMonths, setValidityMonths] = useState("12");
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [items, setItems] = useState<EditablePriceListItem[]>([]);
  const [selectedProductToAdd, setSelectedProductToAdd] = useState("");

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.ID, product])),
    [products],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setSelectedProductToAdd("");

    if (priceList) {
      setName(priceList.name);
      setCustomerId(priceList.customerId ? String(priceList.customerId) : NO_CLIENT_VALUE);
      setPaymentTermsDays(String(priceList.paymentTermsDays || 30));
      setValidityMonths(String(priceList.validityMonths || 12));
      setIsDefault(priceList.isDefault);
      setIsActive(priceList.isActive);
      setItems(
        priceList.items.map((item) => {
          const catalogProduct = productsById.get(item.productId) ?? item.product;
          return {
            productId: item.productId,
            productName: catalogProduct?.Name || `Ítem #${item.productId}`,
            productCode: catalogProduct?.Code || "",
            isService: Boolean(catalogProduct?.IsService),
            regularPrice: item.regularPrice,
            negotiatedPrice: item.negotiatedPrice,
            discountPercentage: Math.round(item.discountPercentage * 100) / 100,
            comments: item.comments || "",
          };
        }),
      );
      return;
    }

    setName("");
    setCustomerId(NO_CLIENT_VALUE);
    setPaymentTermsDays("30");
    setValidityMonths("12");
    setIsDefault(false);
    setIsActive(true);
    setItems([]);
  }, [open, priceList, productsById]);

  const availableProducts = useMemo(() => {
    const addedIds = new Set(items.map((item) => item.productId));
    return products.filter((product) => !addedIds.has(product.ID));
  }, [products, items]);

  const handleAddProduct = (rawProductId: string) => {
    const product = productsById.get(Number(rawProductId));
    if (!product) {
      return;
    }

    setItems((prev) => [
      ...prev,
      {
        productId: product.ID,
        productName: product.Name,
        productCode: product.Code,
        isService: product.IsService,
        regularPrice: product.Price,
        negotiatedPrice: product.Price,
        discountPercentage: 0,
        comments: "",
      },
    ]);
    setSelectedProductToAdd("");
  };

  const handleNegotiatedPriceChange = (productId: number, rawValue: string) => {
    const negotiatedPrice = parseNonNegativeNumber(rawValue);
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) {
          return item;
        }
        const discount =
          item.regularPrice > 0 && negotiatedPrice < item.regularPrice
            ? Math.round(((item.regularPrice - negotiatedPrice) / item.regularPrice) * 10000) /
              100
            : 0;
        return {
          ...item,
          negotiatedPrice,
          discountPercentage: discount,
        };
      }),
    );
  };

  const handleDiscountChange = (productId: number, rawValue: string) => {
    const discountPercentage = parseNonNegativeNumber(rawValue, 100);
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) {
          return item;
        }
        const negotiatedPrice =
          item.regularPrice > 0
            ? Math.round(item.regularPrice * (1 - discountPercentage / 100))
            : item.negotiatedPrice;
        return {
          ...item,
          discountPercentage,
          negotiatedPrice,
        };
      }),
    );
  };

  const handleCommentsChange = (productId: number, comments: string) => {
    setItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, comments } : item)),
    );
  };

  const handleRemoveItem = (productId: number) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      toast.error("El nombre de la lista es obligatorio");
      return;
    }

    if (items.length === 0) {
      toast.error("Agrega al menos un producto o servicio a la lista");
      return;
    }

    const hasInvalidPrice = items.some(
      (item) => item.negotiatedPrice <= 0 || item.regularPrice <= 0,
    );
    if (hasInvalidPrice) {
      toast.error("Todos los ítems deben tener precio mayor a 0");
      return;
    }

    const numericCustomerId =
      customerId !== NO_CLIENT_VALUE ? Number(customerId) : undefined;
    const selectedClient = numericCustomerId
      ? clients.find((client) => client.ID === numericCustomerId)
      : undefined;

    await onSave({
      customerId: numericCustomerId,
      customerName: selectedClient
        ? selectedClient.Company || selectedClient.Name
        : "Lista general",
      name: trimmedName,
      paymentTermsDays: parsePositiveInt(paymentTermsDays, 30),
      validityMonths: parsePositiveInt(validityMonths, 12),
      isDefault,
      isActive,
      items: items.map((item) => ({
        productId: item.productId,
        regularPrice: item.regularPrice,
        negotiatedPrice: item.negotiatedPrice,
        discountPercentage: item.discountPercentage,
        comments: item.comments.trim() || undefined,
      })),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{priceList ? "Editar Lista de Precios" : "Nueva Lista de Precios"}</span>
            {priceList?.code ? (
              <Badge variant="secondary" className="font-mono text-xs">
                {priceList.code}
              </Badge>
            ) : null}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto -mx-1.5 px-1.5 py-1 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="price-list-name">Nombre de la lista *</Label>
            <Input
              id="price-list-name"
              placeholder="Ej. Tarifa Preferencial Postobón 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-1">
              <Label>Cliente asociado</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar cliente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CLIENT_VALUE}>Lista general (sin cliente)</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client.ID} value={String(client.ID)}>
                      {client.Company || client.Name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="price-list-payment">Plazo de pago (días)</Label>
              <Input
                id="price-list-payment"
                type="number"
                min="1"
                value={paymentTermsDays}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setPaymentTermsDays(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="price-list-validity">Vigencia (meses)</Label>
              <Input
                id="price-list-validity"
                type="number"
                min="1"
                value={validityMonths}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setValidityMonths(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Lista predeterminada</p>
                <p className="text-xs text-muted-foreground">
                  Aplica a clientes sin lista propia
                </p>
              </div>
              <Switch checked={isDefault} onCheckedChange={setIsDefault} />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Lista activa</p>
                <p className="text-xs text-muted-foreground">
                  Disponible al crear cotizaciones
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Productos / Servicios incluidos *</h3>
                <p className="text-xs text-muted-foreground">
                  Define el precio negociado o descuento sobre el catálogo base
                </p>
              </div>
              <Select
                value={selectedProductToAdd}
                onValueChange={handleAddProduct}
                disabled={availableProducts.length === 0}
              >
                <SelectTrigger className="w-full sm:w-72">
                  <SelectValue
                    placeholder={
                      availableProducts.length === 0
                        ? "Todos los ítems agregados"
                        : "Agregar producto o servicio..."
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableProducts.map((product) => (
                    <SelectItem key={product.ID} value={String(product.ID)}>
                      {product.Name} · {formatCurrency(product.Price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Selecciona productos o servicios del catálogo para configurar sus precios.
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="rounded-xl border border-border bg-card p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-sm">{item.productName}</span>
                          {item.productCode ? (
                            <Badge variant="secondary" className="font-mono text-[11px]">
                              {item.productCode}
                            </Badge>
                          ) : null}
                          <Badge variant="outline" className="text-[11px] gap-1">
                            {item.isService ? (
                              <Wrench className="h-3 w-3" />
                            ) : (
                              <Package className="h-3 w-3" />
                            )}
                            {item.isService ? "Servicio" : "Producto"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Precio catálogo: {formatCurrency(item.regularPrice)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => handleRemoveItem(item.productId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">
                          Precio negociado *
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.negotiatedPrice}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleNegotiatedPriceChange(item.productId, e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-muted-foreground">Descuento (%)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={item.discountPercentage}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleDiscountChange(item.productId, e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-muted-foreground">
                          Observación (opcional)
                        </Label>
                        <Input
                          placeholder="Ej. Incluye transporte"
                          value={item.comments}
                          onChange={(e) =>
                            handleCommentsChange(item.productId, e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              <Plus className="h-4 w-4" />
              {isSaving
                ? "Guardando..."
                : priceList
                  ? "Guardar Cambios"
                  : "Crear Lista"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
