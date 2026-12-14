import { useState } from "react";
import { Building2, FileText, Layers, Plus, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import z from "zod";
import { Company } from "@/entities/Company";
import { useActiveCompany, useCompany } from "@/useCases/useCompany";
import { CreateCompanyDialog } from "@/components/organisms/company/CreateCompanyDialog";
import { MainLayout } from "@/templates/MainLayout";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Switch } from "@/components/atoms/Switch";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/molecules/Form";

const companySettingsSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  nit: z.string().min(4, "El identificador fiscal debe tener al menos 4 caracteres"),
  economicActivity: z.string().optional(),
  email: z.email("Correo electrónico inválido").or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  website: z.url("URL inválida").optional().or(z.literal("")),
  defaultTaxRate: z
    .string()
    .refine(
      (val) =>
        val.trim() === "" ||
        (Number.isFinite(Number(val)) && Number(val) >= 0 && Number(val) <= 100),
      "Debe estar entre 0% y 100%",
    ),
  pdfHeaderImage: z.url("URL inválida").optional().or(z.literal("")),
  pdfShowBorder: z.boolean(),
  moduleInventory: z.boolean(),
  moduleQuotations: z.boolean(),
  moduleAccounting: z.boolean(),
});

type CompanySettingsFormData = z.infer<typeof companySettingsSchema>;

function CompanySettingsForm({
  company,
  isSaving,
  onSave,
}: {
  company: Company;
  isSaving: boolean;
  onSave: (data: CompanySettingsFormData) => Promise<void>;
}) {
  const form = useForm<CompanySettingsFormData>({
    resolver: zodResolver(companySettingsSchema),
    defaultValues: {
      name: company.name,
      nit: company.nit,
      economicActivity: company.economicActivity || "",
      email: company.email || "",
      phone: company.phone || "",
      address: company.address || "",
      website: company.website || "",
      defaultTaxRate:
        (company.defaultTaxRate ?? 0) > 0 ? String(company.defaultTaxRate) : "",
      pdfHeaderImage: company.pdfHeaderImage || "",
      pdfShowBorder: company.pdfShowBorder,
      moduleInventory: company.enabledModules.inventory,
      moduleQuotations: company.enabledModules.quotations,
      moduleAccounting: company.enabledModules.accounting,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSave)} className="space-y-6">
        <div className="border border-border bg-card p-6 rounded-xl shadow-xs">
          <h2 className="mb-6 text-lg font-bold">Datos de la Empresa</h2>

          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre o Razón Social *</FormLabel>
                    <FormControl>
                      <Input placeholder="Mi Empresa S.A.S." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="economicActivity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actividad Económica</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. Comercio, servicios, consultoría..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correo Electrónico</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="contacto@empresa.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono</FormLabel>
                    <FormControl>
                      <Input placeholder="+57 300 000 0000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dirección</FormLabel>
                  <FormControl>
                    <Input placeholder="Dirección principal" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="nit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>NIT / Identificador Fiscal *</FormLabel>
                    <FormControl>
                      <Input placeholder="NIT / RUT / RUC / RFC" {...field} />
                    </FormControl>
                    <FormDescription>Identificador tributario de tu empresa</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sitio Web</FormLabel>
                    <FormControl>
                      <Input placeholder="https://miempresa.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="defaultTaxRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tasa de Impuesto por Defecto (%)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      placeholder="0"
                      value={field.value}
                      onChange={(e) =>
                        field.onChange(e.target.value.replace(/^0+(?=\d)/, ""))
                      }
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    />
                  </FormControl>
                  <FormDescription>
                    Porcentaje aplicado por defecto en tus cotizaciones y documentos
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="border border-border bg-card p-6 rounded-xl shadow-xs">
          <div className="flex items-center gap-2 mb-2">
            <Layers className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">Módulos Activos de la Empresa</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Activa únicamente los módulos que necesita tu operación. Puedes cambiarlo en cualquier momento.
          </p>

          <div className="space-y-4">
            <FormField
              control={form.control}
              name="moduleInventory"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border bg-muted/20 p-4">
                  <div className="space-y-0.5 pr-4">
                    <FormLabel className="text-base">Inventario y control de stock</FormLabel>
                    <FormDescription>
                      Control de existencias físicas, entradas, salidas y Kardex
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="moduleQuotations"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border bg-muted/20 p-4">
                  <div className="space-y-0.5 pr-4">
                    <FormLabel className="text-base">Cotizaciones</FormLabel>
                    <FormDescription>
                      Creación, seguimiento y exportación de presupuestos en PDF
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="moduleAccounting"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border bg-muted/20 p-4">
                  <div className="space-y-0.5 pr-4">
                    <FormLabel className="text-base">Contabilidad general</FormLabel>
                    <FormDescription>
                      Plan de cuentas, libro diario, balance general y estado de resultados
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="border border-border bg-card p-6 rounded-xl shadow-xs">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">Personalización del PDF</h2>
          </div>

          <p className="text-sm text-muted-foreground mb-6">
            Sube una imagen de encabezado personalizada con tu logo para tus documentos PDF.
          </p>

          <div className="space-y-6">
            <FormField
              control={form.control}
              name="pdfHeaderImage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Imagen de Encabezado (URL)</FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." {...field} />
                  </FormControl>
                  <FormDescription>
                    Tamaño recomendado: 1200x200 píxeles (proporción 6:1)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="pdfShowBorder"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border bg-muted/20 p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Mostrar línea separadora</FormLabel>
                    <FormDescription>
                      Añade una línea debajo del encabezado del PDF
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </div>

        <Button type="submit" size="lg" disabled={isSaving}>
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? "Guardando..." : "Guardar Cambios"}
        </Button>
      </form>
    </Form>
  );
}

export const Settings = () => {
  const activeCompany = useActiveCompany();
  const { updateCompany, isLoading, hasLoaded } = useCompany();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const handleSave = async (data: CompanySettingsFormData) => {
    if (!activeCompany) {
      return;
    }

    const result = await updateCompany(activeCompany.id, {
      name: data.name.trim(),
      nit: data.nit.trim(),
      economicActivity: data.economicActivity?.trim() || "",
      email: data.email.trim(),
      phone: data.phone?.trim() || "",
      address: data.address?.trim() || "",
      website: data.website?.trim() || "",
      defaultTaxRate:
        data.defaultTaxRate.trim() === "" ? 0 : Number(data.defaultTaxRate),
      pdfHeaderImage: data.pdfHeaderImage?.trim() || "",
      pdfShowBorder: data.pdfShowBorder,
      enabledModules: {
        ...activeCompany.enabledModules,
        inventory: data.moduleInventory,
        quotations: data.moduleQuotations,
        accounting: data.moduleAccounting,
      },
    });

    if (!result.success) {
      toast.error(result.error || "Error al guardar la configuración");
      return;
    }

    toast.success("Configuración guardada exitosamente");
  };

  return (
    <MainLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Configuración</h1>
        <p className="mt-1 text-muted-foreground">
          Información de tu empresa, módulos activos y personalización de PDFs
        </p>
      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        {!activeCompany ? (
          <div className="border border-border bg-card p-8 rounded-xl text-center space-y-4">
            <Building2 className="h-10 w-10 text-primary mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold">
                {hasLoaded ? "Aún no tienes una empresa configurada" : "Cargando empresa..."}
              </h2>
              <p className="text-sm text-muted-foreground">
                Crea tu primera empresa para administrar sus datos, módulos y documentos.
              </p>
            </div>
            {hasLoaded ? (
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Crear empresa
              </Button>
            ) : null}
          </div>
        ) : (
          <CompanySettingsForm
            key={activeCompany.id}
            company={activeCompany}
            isSaving={isLoading}
            onSave={handleSave}
          />
        )}
      </div>

      <CreateCompanyDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </MainLayout>
  );
};
