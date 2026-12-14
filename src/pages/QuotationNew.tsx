import { MainLayout } from "@/templates/MainLayout";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/molecules/Select";
import { Textarea } from "@/components/atoms/Textarea";
import { QuotationItem } from "@/entities/QuotationItem";
import {
  formatCurrency,
  generateQuotationNumber,
} from "@/lib/utils";

import { useClient } from "@/useCases/useClient";
import { useCustomerPriceList } from "@/useCases/usePriceList";
import { useProduct } from "@/useCases/useProduct";
import { useQuotation } from "@/useCases/useQuotation";
import {
  QuotationProductPickerDialog,
  SelectedCatalogProduct,
} from "@/components/organisms/quotations/QuotationProductPickerDialog";
import { ArrowLeft, Plus, Tag, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

function calculateLineTotals(
  quantity: number,
  unitPrice: number,
  discount: number,
  taxRate: number,
): { subtotal: number; taxAmount: number } {
  const subtotal = quantity * unitPrice * (1 - discount / 100);
  const taxAmount = subtotal * (taxRate / 100);
  return { subtotal, taxAmount };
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

function buildTaxBreakdown(items: QuotationItem[]): { rate: number; amount: number }[] {
  const grouped = new Map<number, number>();
  items.forEach((item) => {
    grouped.set(item.TaxRate, (grouped.get(item.TaxRate) ?? 0) + item.TaxAmount);
  });

  return Array.from(grouped.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([rate, amount]) => ({ rate, amount }));
}

export const QuotationNew = () => {
  const navigate = useNavigate();
  const { clients } = useClient();
  const { products } = useProduct();
  const { addQuotation, isLoading } = useQuotation();

  // React Query fetches automatically on mount

  const [clientId, setClientId] = useState("");
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [introductionText, setIntroductionText] = useState("");
  const [scopeDetails, setScopeDetails] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [warrantyInfo, setWarrantyInfo] = useState("");
  const [notes, setNotes] = useState("");
  const [validDays, setValidDays] = useState(30);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const lastAppliedPriceListKeyRef = useRef<string>("");

  const selectedClientId = clientId ? Number(clientId) : null;
  const selectedClient = clients.find((c) => c.ID === selectedClientId);
  const { priceList, isLoading: isLoadingPriceList } = useCustomerPriceList(selectedClientId);
  const hasActivePriceList = Boolean(priceList && priceList.items.length > 0);
  const addedProductIds = useMemo(
    () => new Set(items.map((item) => item.ProductID)),
    [items],
  );

  useEffect(() => {
    const key = `${selectedClientId ?? 0}:${priceList?.id ?? 0}`;
    if (lastAppliedPriceListKeyRef.current === key) {
      return;
    }
    lastAppliedPriceListKeyRef.current = key;

    if (!priceList || priceList.items.length === 0) {
      return;
    }

    const negotiatedByProductId = new Map(
      priceList.items.map((plItem) => [plItem.productId, plItem.negotiatedPrice]),
    );

    setItems((prevItems) => {
      if (prevItems.length === 0) {
        return prevItems;
      }

      let changed = false;
      const updated = prevItems.map((item) => {
        const negotiatedPrice = negotiatedByProductId.get(item.ProductID);
        if (negotiatedPrice === undefined || negotiatedPrice === item.UnitPrice) {
          return item;
        }
        changed = true;
        const totals = calculateLineTotals(
          item.Quantity,
          negotiatedPrice,
          item.Discount,
          item.TaxRate,
        );
        return {
          ...item,
          UnitPrice: negotiatedPrice,
          Subtotal: totals.subtotal,
          TaxAmount: totals.taxAmount,
        };
      });

      if (changed) {
        toast.info(`Precios actualizados según la lista: ${priceList.name}`);
      }
      return changed ? updated : prevItems;
    });
  }, [selectedClientId, priceList]);

  const addItem = ({ product, unitPrice }: SelectedCatalogProduct) => {
    const existingItem = items.find((i) => i.ProductID === product.ID);
    if (existingItem) {
      setItems(
        items.map((i) => {
          if (i.ProductID !== product.ID) {
            return i;
          }
          const nextQuantity = i.Quantity + 1;
          const totals = calculateLineTotals(nextQuantity, i.UnitPrice, i.Discount, i.TaxRate);
          return {
            ...i,
            Quantity: nextQuantity,
            Subtotal: totals.subtotal,
            TaxAmount: totals.taxAmount,
          };
        }),
      );
      toast.success(`Cantidad aumentada: "${product.Name}"`);
      return;
    }

    const itemTaxRate = product.TaxRate ?? 0;
    const totals = calculateLineTotals(1, unitPrice, 0, itemTaxRate);
    const newItem: QuotationItem = {
      ProductID: product.ID,
      ProductName: product.Name,
      Description: product.Description,
      Quantity: 1,
      UnitPrice: unitPrice,
      Discount: 0,
      TaxRate: itemTaxRate,
      TaxAmount: totals.taxAmount,
      Subtotal: totals.subtotal,
    };
    setItems([...items, newItem]);
    toast.success(`"${product.Name}" agregado`);
  };

  const updateItem = (id: number, updates: Partial<QuotationItem>) => {
    setItems(
      items.map((item) => {
        if (item.ProductID === id) {
          const updated = { ...item, ...updates };
          const totals = calculateLineTotals(
            updated.Quantity,
            updated.UnitPrice,
            updated.Discount,
            updated.TaxRate,
          );
          updated.Subtotal = totals.subtotal;
          updated.TaxAmount = totals.taxAmount;
          return updated;
        }
        return item;
      }),
    );
  };

  const removeItem = (id: number) => {
    setItems(items.filter((i) => i.ProductID !== id));
  };

  const subtotal = items.reduce((sum, item) => sum + item.Subtotal, 0);
  const taxAmount = items.reduce((sum, item) => sum + item.TaxAmount, 0);
  const total = subtotal + taxAmount;
  const taxBreakdown = buildTaxBreakdown(items);
  const summaryTaxRate =
    taxBreakdown.length === 1
      ? taxBreakdown[0].rate
      : subtotal > 0
        ? Math.round((taxAmount / subtotal) * 100)
        : 0;

  const handleSubmit = async () => {
    if (!clientId) {
      toast.error("Selecciona un cliente");
      return;
    }

    if (items.length === 0) {
      toast.error("Agrega al menos un producto o servicio");
      return;
    }

    const quotation = {
      Number: generateQuotationNumber(),
      ClientID: Number(clientId),
      ClientName: selectedClient?.Company || selectedClient?.Name || "",
      Items: items,
      Subtotal: subtotal,
      TaxRate: summaryTaxRate,
      TaxAmount: taxAmount,
      Total: total,
      Status: "sent" as const,
      Note: notes.trim(),
      IntroductionText: introductionText.trim(),
      ScopeDetails: scopeDetails.trim(),
      PaymentTerms: paymentTerms.trim(),
      WarrantyInfo: warrantyInfo.trim(),
      ValidUntil: new Date(Date.now() + validDays * 24 * 60 * 60 * 1000),
      CreatedAt: new Date(),
      UpdatedAt: new Date(),
    };

    const result = await addQuotation(quotation);
    if (result.success) {
      toast.success("Cotización creada exitosamente");
      navigate(`/quotations`);
    } else {
      toast.error(result.error || "Error al crear la cotización");
    }
  };

  return (
    <MainLayout>
      <div className="mb-8">
        <Link
          to="/quotations"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a cotizaciones
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Nueva Cotización</h1>
        <p className="mt-1 text-muted-foreground">
          Crea una cotización para un cliente
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Client Selection */}
          <div className="border-2 border-border bg-card p-6 rounded-lg">
            <h2 className="mb-4 text-lg font-bold">Cliente</h2>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un cliente" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.ID} value={client.ID.toString()}>
                    {client.Company
                      ? client.Name
                        ? `${client.Company} — ${client.Name}`
                        : client.Company
                      : client.Name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {clients.length === 0 && (
              <p className="mt-2 text-sm text-muted-foreground">
                No hay clientes.{" "}
                <Link to="/clients" className="underline">
                  Crea uno primero
                </Link>
                .
              </p>
            )}
            {selectedClient && hasActivePriceList && priceList ? (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-secondary/60 px-3 py-1 text-xs font-semibold text-primary">
                <Tag className="h-3.5 w-3.5" />
                Lista de precios activa: {priceList.name}
              </div>
            ) : null}
          </div>

          {/* Document Header */}
          <div className="border-2 border-border bg-card p-6 rounded-lg space-y-4">
            <div>
              <h2 className="text-lg font-bold">Encabezado del documento (opcional)</h2>
              <p className="text-xs text-muted-foreground">
                Aparece encima de la tabla en la vista previa y el PDF
              </p>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">
                Título / Asunto
              </label>
              <Input
                placeholder="Ej. Servicio: Mantenimiento preventivo de motores industriales"
                value={introductionText}
                onChange={(e) => setIntroductionText(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">
                Descripción o alcance breve
              </label>
              <Textarea
                placeholder="Resumen general del servicio o suministro cotizado..."
                value={scopeDetails}
                onChange={(e) => setScopeDetails(e.target.value)}
                rows={2}
                className="mt-1"
              />
            </div>
          </div>

          {/* Items */}
          <div className="border-2 border-border bg-card p-6 rounded-lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Productos/Servicios</h2>
              <Button type="button" onClick={() => setIsPickerOpen(true)}>
                <Plus className="h-4 w-4" />
                Agregar producto/servicio
              </Button>
            </div>

            {items.length === 0 ? (
              <div className="border-2 border-dashed border-border p-8 text-center rounded-lg">
                <p className="text-muted-foreground">
                  Agrega productos o servicios a la cotización
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.ProductID}
                    className="space-y-3 rounded-xl border border-border bg-background/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-foreground">{item.ProductName}</p>
                        {item.Description ? (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {item.Description}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="shrink-0"
                        onClick={() => removeItem(item.ProductID)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end pt-3 border-t border-border/60">
                      <div>
                        <label className="text-xs font-bold uppercase text-muted-foreground">
                          Cantidad
                        </label>
                        <Input
                          type="number"
                          min="1"
                          value={item.Quantity}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            updateItem(item.ProductID, {
                              Quantity: parseNonNegativeNumber(e.target.value),
                            })
                          }
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold uppercase text-muted-foreground">
                          Precio
                        </label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.UnitPrice}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            updateItem(item.ProductID, {
                              UnitPrice: parseNonNegativeNumber(e.target.value),
                            })
                          }
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold uppercase text-muted-foreground">
                          Desc. %
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={item.Discount}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            updateItem(item.ProductID, {
                              Discount: parseNonNegativeNumber(e.target.value, 100),
                            })
                          }
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold uppercase text-muted-foreground">
                          IVA %
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={item.TaxRate}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            updateItem(item.ProductID, {
                              TaxRate: parseNonNegativeNumber(e.target.value, 100),
                            })
                          }
                          className="w-full"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex flex-col sm:items-end justify-end">
                        <label className="text-xs font-bold uppercase text-muted-foreground">
                          Subtotal
                        </label>
                        <p className="font-bold tabular-nums">
                          {formatCurrency(item.Subtotal)}
                        </p>
                        {item.TaxAmount > 0 ? (
                          <span className="text-xs text-muted-foreground tabular-nums">
                            + IVA {formatCurrency(item.TaxAmount)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conditions, Delivery & Notes */}
          <div className="border-2 border-border bg-card p-6 rounded-lg space-y-4">
            <h2 className="text-lg font-bold">Condiciones, entrega y notas</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground">
                  Condiciones y forma de pago
                </label>
                <Textarea
                  placeholder="Ej. - 50% anticipo para iniciar&#10;- 50% contra entrega&#10;Transferencia bancaria"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground">
                  Entrega y garantía
                </label>
                <Textarea
                  placeholder="Ej. Tiempo de entrega: 5 a 8 días hábiles&#10;Garantía: 6 meses por servicio"
                  value={warrantyInfo}
                  onChange={(e) => setWarrantyInfo(e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">
                Notas adicionales
              </label>
              <Textarea
                placeholder="Notas adicionales para el cliente..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="mt-1"
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-6">
          <div className="border-2 border-border bg-card p-6 rounded-lg">
            <h2 className="mb-4 text-lg font-bold">Resumen</h2>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {taxBreakdown.length === 0 ? (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">IVA (0%)</span>
                  <span>{formatCurrency(0)}</span>
                </div>
              ) : (
                taxBreakdown.map((entry) => (
                  <div key={entry.rate} className="flex justify-between">
                    <span className="text-muted-foreground">
                      IVA ({entry.rate}%)
                    </span>
                    <span>{formatCurrency(entry.amount)}</span>
                  </div>
                ))
              )}
              <div className="border-t-2 border-border pt-3">
                <div className="flex justify-between">
                  <span className="text-lg font-bold">Total</span>
                  <span className="text-lg font-bold">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <label className="text-xs font-bold uppercase text-muted-foreground">
                Válida por (días)
              </label>
              <Input
                type="number"
                min="1"
                value={validDays}
                onChange={(e) => setValidDays(Number(e.target.value))}
                className="mt-1"
              />
            </div>

            <Button
              onClick={handleSubmit}
              className="mt-6 w-full"
              size="lg"
              disabled={isLoading}
            >
              Crear Cotización
            </Button>
          </div>
        </div>
      </div>

      <QuotationProductPickerDialog
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        products={products}
        priceList={priceList}
        isLoadingPriceList={isLoadingPriceList}
        clientName={selectedClient?.Company || selectedClient?.Name}
        addedProductIds={addedProductIds}
        onSelectItem={addItem}
      />
    </MainLayout>
  );
};
