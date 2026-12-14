import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Package, Plus, Sparkles, Trash2, Wrench } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/molecules/Dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/molecules/Form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/molecules/Select";
import { Badge } from "@/components/atoms/Badge";
import { Input } from "@/components/atoms/Input";
import { Textarea } from "@/components/atoms/Textarea";
import { Button } from "@/components/atoms/Button";
import { Switch } from "@/components/atoms/Switch";
import { Product } from "@/entities/Product";
import { useActiveCompany } from "@/useCases/useCompany";
import { generateItemDescription } from "@/useCases/useAI";
import { cn } from "@/lib/utils";

const CUSTOM_CATEGORY_VALUE = "__custom__";
const MAX_DESCRIPTION_LENGTH = 200;

const SERVICE_UNITS = [
  { value: "SRV", label: "Por servicio" },
  { value: "HR", label: "Por hora" },
  { value: "DIA", label: "Por día" },
  { value: "VIS", label: "Por visita" },
  { value: "PROY", label: "Por proyecto" },
  { value: "MES", label: "Mensual" },
] as const;

const PRODUCT_UNITS = [
  { value: "UND", label: "Unidad" },
  { value: "CAJA", label: "Caja" },
  { value: "PAR", label: "Par" },
  { value: "KG", label: "Kilogramo" },
  { value: "L", label: "Litro" },
  { value: "M", label: "Metro" },
  { value: "PAQ", label: "Paquete" },
] as const;

const SERVICE_CATEGORIES = [
  "Mantenimiento preventivo",
  "Mantenimiento correctivo",
  "Instalación y montaje",
  "Reparación / Rebobinado",
  "Diagnóstico e inspección",
  "Soporte técnico",
  "Consultoría / Asesoría",
  "Capacitación",
  "Transporte / Logística",
  "General",
] as const;

const PRODUCT_CATEGORIES = [
  "General",
  "Repuestos y accesorios",
  "Equipos y maquinaria",
  "Insumos y materiales",
  "Ropa y calzado",
  "Electrónica",
  "Alimentos y bebidas",
  "Papelería y oficina",
] as const;

const attributeSchema = z.object({
  key: z.string(),
  value: z.string(),
});

const productSchema = z.object({
  Name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  Description: z
    .string()
    .max(
      MAX_DESCRIPTION_LENGTH,
      `La descripción no puede superar ${MAX_DESCRIPTION_LENGTH} caracteres`,
    )
    .optional(),
  Price: z
    .string()
    .refine(
      (val) => val.trim() !== "" && Number.isFinite(Number(val)) && Number(val) > 0,
      "El precio debe ser mayor a 0",
    ),
  PackageUnit: z.string().min(1),
  Category: z.string().optional(),
  TaxRate: z
    .string()
    .refine(
      (val) =>
        val.trim() === "" ||
        (Number.isFinite(Number(val)) && Number(val) >= 0 && Number(val) <= 100),
      "Debe estar entre 0% y 100%",
    ),
  IsService: z.boolean(),
  TrackInventory: z.boolean(),
  InitialStock: z
    .string()
    .refine(
      (val) => val.trim() === "" || (Number.isFinite(Number(val)) && Number(val) >= 0),
      "Mínimo 0",
    ),
  MinStock: z
    .string()
    .refine(
      (val) => val.trim() === "" || (Number.isFinite(Number(val)) && Number(val) >= 0),
      "Mínimo 0",
    ),
  Attributes: z.array(attributeSchema),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  existingCategories?: string[];
  onSave: (data: Omit<Product, "ID" | "CreatedAt">) => void;
}

function toAttributeEntries(attrs?: Record<string, string>) {
  if (!attrs) {
    return [];
  }

  return Object.entries(attrs).map(([key, value]) => ({ key, value }));
}

function toAttributeRecord(entries: { key: string; value: string }[]): Record<string, string> {
  const result: Record<string, string> = {};

  entries.forEach(({ key, value }) => {
    const trimmedKey = key.trim();
    const trimmedValue = value.trim();

    if (trimmedKey && trimmedValue) {
      result[trimmedKey] = trimmedValue;
    }
  });

  return result;
}

function sanitizeNumericString(raw: string): string {
  return raw.replace(/^0+(?=\d)/, "");
}

const NUMERIC_ONLY_PATTERN = /^\d+(\.\d+)?$/;

function buildSuggestedName(
  category: string,
  attributes: { key: string; value: string }[],
): string {
  const trimmedCategory = category.trim();
  const baseCategory =
    trimmedCategory && trimmedCategory !== "General" ? trimmedCategory : "";

  const specParts = attributes
    .map(({ key, value }) => {
      const trimmedValue = value.trim();
      const trimmedKey = key.trim();

      if (!trimmedValue) {
        return "";
      }

      if (NUMERIC_ONLY_PATTERN.test(trimmedValue) && trimmedKey) {
        return `${trimmedKey} ${trimmedValue}`;
      }

      return trimmedValue;
    })
    .filter(Boolean);

  if (baseCategory && specParts.length > 0) {
    return `${baseCategory} - ${specParts.join(" · ")}`;
  }

  if (baseCategory) {
    return baseCategory;
  }

  return specParts.join(" · ");
}

function buildCategoryOptions(
  baseCategories: readonly string[],
  existingCategories: string[],
): string[] {
  const seen = new Set<string>(baseCategories);
  const merged = [...baseCategories];

  existingCategories.forEach((cat) => {
    const trimmed = cat.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      merged.push(trimmed);
    }
  });

  return merged;
}

export function ProductDialog({
  open,
  onOpenChange,
  product,
  existingCategories = [],
  onSave,
}: ProductDialogProps) {
  const activeCompany = useActiveCompany();
  const defaultTaxRate = activeCompany?.defaultTaxRate ?? 19;
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [isNameManuallyEdited, setIsNameManuallyEdited] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      Name: "",
      Description: "",
      Price: "",
      PackageUnit: "UND",
      Category: "General",
      TaxRate: defaultTaxRate > 0 ? String(defaultTaxRate) : "",
      IsService: false,
      TrackInventory: false,
      InitialStock: "",
      MinStock: "",
      Attributes: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "Attributes",
  });

  useEffect(() => {
    if (product) {
      const baseCats = product.IsService ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES;
      const allCats = buildCategoryOptions(baseCats, existingCategories);
      const currentCategory = product.Category?.trim() || "General";

      setIsCustomCategory(!allCats.includes(currentCategory));
      setIsNameManuallyEdited(true);

      form.reset({
        Name: product.Name,
        Description: product.Description || "",
        Price: product.Price > 0 ? String(product.Price) : "",
        PackageUnit:
          product.PackageUnit || (product.IsService ? "SRV" : "UND"),
        Category: currentCategory,
        TaxRate:
          (product.TaxRate ?? defaultTaxRate) > 0
            ? String(product.TaxRate ?? defaultTaxRate)
            : "",
        IsService: product.IsService,
        TrackInventory: product.IsService ? false : Boolean(product.TrackInventory),
        InitialStock: product.InitialStock > 0 ? String(product.InitialStock) : "",
        MinStock: product.MinStock > 0 ? String(product.MinStock) : "",
        Attributes: toAttributeEntries(product.CustomAttributes),
      });
      return;
    }

    setIsCustomCategory(false);
    setIsNameManuallyEdited(false);

    form.reset({
      Name: "",
      Description: "",
      Price: "",
      PackageUnit: "UND",
      Category: "General",
      TaxRate: defaultTaxRate > 0 ? String(defaultTaxRate) : "",
      IsService: false,
      TrackInventory: false,
      InitialStock: "",
      MinStock: "",
      Attributes: [],
    });
  }, [product, open, defaultTaxRate, existingCategories, form]);

  useEffect(() => {
    if (!open && abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGeneratingDescription(false);
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [open]);

  const isService = form.watch("IsService");
  const trackInventory = form.watch("TrackInventory");
  const watchedName = form.watch("Name") || "";
  const currentCategory = form.watch("Category") || "General";
  const watchedAttributes = form.watch("Attributes");
  const unitOptions = isService ? SERVICE_UNITS : PRODUCT_UNITS;
  const categoryOptions = buildCategoryOptions(
    isService ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES,
    existingCategories,
  );
  const suggestedNamePreview = buildSuggestedName(currentCategory, watchedAttributes);
  const effectiveItemName = watchedName.trim() || suggestedNamePreview.trim();
  const canGenerateDescription = effectiveItemName.length >= 2;

  const applySuggestedNameIfAuto = (
    nextCategory: string,
    nextAttributes: { key: string; value: string }[],
  ) => {
    if (isNameManuallyEdited) {
      return;
    }

    const suggested = buildSuggestedName(nextCategory, nextAttributes);
    if (suggested) {
      form.setValue("Name", suggested, { shouldValidate: true });
    }
  };

  const handleAssembleName = () => {
    const suggested = buildSuggestedName(
      form.getValues("Category") || "",
      form.getValues("Attributes"),
    );

    if (!suggested) {
      return;
    }

    setIsNameManuallyEdited(false);
    form.setValue("Name", suggested, { shouldValidate: true });
  };

  const handleGenerateDescription = async () => {
    if (!canGenerateDescription || isGeneratingDescription) {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGeneratingDescription(true);

    try {
      const currentUnit = form.getValues("PackageUnit");
      const unitLabel =
        unitOptions.find((u) => u.value === currentUnit)?.label || currentUnit;

      const result = await generateItemDescription(
        {
          name: effectiveItemName,
          isService,
          category: form.getValues("Category") || "",
          packageUnit: unitLabel,
          attributes: toAttributeRecord(form.getValues("Attributes")),
          companyName: activeCompany?.name || "",
          companyActivity: activeCompany?.economicActivity || "",
        },
        controller.signal,
      );

      if (controller.signal.aborted) {
        return;
      }

      if (result.success && result.description) {
        const clampedDescription = result.description
          .slice(0, MAX_DESCRIPTION_LENGTH)
          .trim();
        form.setValue("Description", clampedDescription, {
          shouldDirty: true,
          shouldValidate: true,
        });
        toast.success("Descripción generada con IA");
      } else if (result.error) {
        toast.error(result.error);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsGeneratingDescription(false);
      }
    }
  };

  const handleTypeChange = (nextIsService: boolean) => {
    form.setValue("IsService", nextIsService);

    const currentUnit = form.getValues("PackageUnit");
    const targetUnits = nextIsService ? SERVICE_UNITS : PRODUCT_UNITS;
    const isCurrentInTarget = targetUnits.some((u) => u.value === currentUnit);

    if (!isCurrentInTarget) {
      form.setValue("PackageUnit", nextIsService ? "SRV" : "UND", {
        shouldValidate: true,
      });
    }

    if (nextIsService) {
      form.setValue("TrackInventory", false);
    }

    if (!isCustomCategory) {
      const nextCategories = buildCategoryOptions(
        nextIsService ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES,
        existingCategories,
      );
      const selectedCategory = form.getValues("Category") || "General";
      if (!nextCategories.includes(selectedCategory)) {
        form.setValue("Category", "General");
        applySuggestedNameIfAuto("General", form.getValues("Attributes"));
      }
    }
  };

  const handleCategorySelect = (value: string) => {
    if (value === CUSTOM_CATEGORY_VALUE) {
      setIsCustomCategory(true);
      form.setValue("Category", "");
      return;
    }

    setIsCustomCategory(false);
    form.setValue("Category", value);
    applySuggestedNameIfAuto(value, form.getValues("Attributes"));
  };

  const handleSubmit = (data: ProductFormData) => {
    onSave({
      Code: product?.Code || "",
      Name: data.Name.trim(),
      Description: data.Description?.trim() || "",
      Price: Number(data.Price),
      Unit: 1,
      PackageUnit: data.PackageUnit,
      Category: data.Category?.trim() || "General",
      TaxRate: data.TaxRate.trim() === "" ? 0 : Number(data.TaxRate),
      IsService: data.IsService,
      TrackInventory: data.IsService ? false : data.TrackInventory,
      InitialStock:
        data.IsService || data.InitialStock.trim() === ""
          ? 0
          : Number(data.InitialStock),
      MinStock:
        data.IsService || data.MinStock.trim() === ""
          ? 0
          : Number(data.MinStock),
      CustomAttributes: toAttributeRecord(data.Attributes),
    });
    form.reset();
  };

  const submitLabel = product
    ? "Guardar Cambios"
    : isService
      ? "Crear Servicio"
      : "Crear Producto";

  const selectCategoryValue = isCustomCategory
    ? CUSTOM_CATEGORY_VALUE
    : categoryOptions.includes(currentCategory)
      ? currentCategory
      : "General";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-lg max-h-[92vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{product ? "Editar Ítem" : "Nuevo Ítem"}</span>
            {product?.Code ? (
              <Badge variant="secondary" className="font-mono text-xs">
                {product.Code}
              </Badge>
            ) : null}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted/40 border border-border">
              <button
                type="button"
                onClick={() => handleTypeChange(false)}
                className={cn(
                  "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all",
                  !isService
                    ? "bg-card text-primary shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Package className="h-4 w-4" />
                Producto físico
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange(true)}
                className={cn(
                  "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all",
                  isService
                    ? "bg-card text-primary shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Wrench className="h-4 w-4" />
                Servicio
              </button>
            </div>

            <FormField
              control={form.control}
              name="Name"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Nombre *</FormLabel>
                    <button
                      type="button"
                      onClick={handleAssembleName}
                      disabled={!suggestedNamePreview}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-40 disabled:no-underline"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Armar nombre
                    </button>
                  </div>
                  <FormControl>
                    <Input
                      placeholder={
                        isService
                          ? "Ej. Mantenimiento preventivo - Motor · 1 HP"
                          : "Ej. Camisetas - Polo · M · Negro"
                      }
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        setIsNameManuallyEdited(e.target.value.trim().length > 0);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="Description"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Descripción</FormLabel>
                    <button
                      type="button"
                      onClick={handleGenerateDescription}
                      disabled={isGeneratingDescription || !canGenerateDescription}
                      title={
                        canGenerateDescription
                          ? "Generar descripción automáticamente con IA"
                          : "Escribe un nombre o elige categoría y especificaciones primero"
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-secondary/70 px-3 py-1 text-xs font-semibold text-primary hover:bg-secondary transition-colors disabled:opacity-40 disabled:hover:bg-secondary/70"
                    >
                      {isGeneratingDescription ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {isGeneratingDescription ? "Generando..." : "Generar"}
                    </button>
                  </div>
                  <FormControl>
                    <Textarea
                      rows={3}
                      maxLength={MAX_DESCRIPTION_LENGTH}
                      disabled={isGeneratingDescription}
                      placeholder={
                        isService
                          ? "Alcance o detalle del servicio (opcional)"
                          : "Características del producto (opcional)"
                      }
                      {...field}
                    />
                  </FormControl>
                  <div className="flex items-center justify-between gap-2">
                    <FormMessage />
                    <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                      {(field.value || "").length}/{MAX_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="Price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Precio *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(sanitizeNumericString(e.target.value))
                        }
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="PackageUnit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {isService ? "Modalidad de cobro *" : "Unidad de medida *"}
                    </FormLabel>
                    <Select
                      key={isService ? "service-unit" : "product-unit"}
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {unitOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="Category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <Select
                      key={isService ? "service-category" : "product-category"}
                      onValueChange={handleCategorySelect}
                      value={selectCategoryValue}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar categoría" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categoryOptions.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_CATEGORY_VALUE}>
                          Otra categoría...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {isCustomCategory ? (
                      <Input
                        placeholder="Escribe el nombre de la categoría"
                        value={field.value || ""}
                        onChange={(e) => {
                          field.onChange(e);
                          applySuggestedNameIfAuto(
                            e.target.value,
                            form.getValues("Attributes"),
                          );
                        }}
                        className="mt-2"
                      />
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="TaxRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Impuesto (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        placeholder="0"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(sanitizeNumericString(e.target.value))
                        }
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {!isService ? (
              <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                <FormField
                  control={form.control}
                  name="TrackInventory"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between">
                      <div className="space-y-0.5 pr-4">
                        <FormLabel className="text-sm font-semibold">
                          Controlar inventario
                        </FormLabel>
                        <p className="text-xs text-muted-foreground">
                          Lleva control de existencias y stock mínimo para este producto
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {trackInventory ? (
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                    <FormField
                      control={form.control}
                      name="InitialStock"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Stock Inicial</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              placeholder="0"
                              value={field.value}
                              onChange={(e) =>
                                field.onChange(sanitizeNumericString(e.target.value))
                              }
                              onBlur={field.onBlur}
                              name={field.name}
                              ref={field.ref}
                              className="h-9 bg-card"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="MinStock"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Stock Mínimo</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              placeholder="0"
                              value={field.value}
                              onChange={(e) =>
                                field.onChange(sanitizeNumericString(e.target.value))
                              }
                              onBlur={field.onBlur}
                              name={field.name}
                              ref={field.ref}
                              className="h-9 bg-card"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2.5 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Especificaciones (opcional)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Ej. Potencia: 1 HP, Talla: M, Color: Azul, Garantía: 6 meses
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => append({ key: "", value: "" })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </Button>
              </div>

              {fields.length > 0 ? (
                <div className="space-y-2">
                  {fields.map((fieldItem, index) => (
                    <div key={fieldItem.id} className="flex items-center gap-2">
                      <FormField
                        control={form.control}
                        name={`Attributes.${index}.key`}
                        render={({ field }) => (
                          <Input
                            placeholder="Atributo (ej. Talla)"
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                              const nextAttrs = [...form.getValues("Attributes")];
                              nextAttrs[index] = { ...nextAttrs[index], key: e.target.value };
                              applySuggestedNameIfAuto(
                                form.getValues("Category") || "",
                                nextAttrs,
                              );
                            }}
                            className="h-9"
                          />
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`Attributes.${index}.value`}
                        render={({ field }) => (
                          <Input
                            placeholder="Valor (ej. M)"
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                              const nextAttrs = [...form.getValues("Attributes")];
                              nextAttrs[index] = { ...nextAttrs[index], value: e.target.value };
                              applySuggestedNameIfAuto(
                                form.getValues("Category") || "",
                                nextAttrs,
                              );
                            }}
                            className="h-9"
                          />
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          remove(index);
                          applySuggestedNameIfAuto(
                            form.getValues("Category") || "",
                            form.getValues("Attributes"),
                          );
                        }}
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">{submitLabel}</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
