import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, CheckCircle2, Loader2, Search } from "lucide-react";
import { CompanyModules, DEFAULT_COMPANY_MODULES } from "@/entities/Company";
import { useAuth } from "@/useCases/auth";
import { lookupCompanyByNIT, useCompany } from "@/useCases/useCompany";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Label } from "@/components/atoms/Label";
import { Switch } from "@/components/atoms/Switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/molecules/Dialog";

interface CreateCompanyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface LookupMeta {
  status: string;
  chamberOfCommerce: string;
  ciiuCode: string;
}

export function CreateCompanyDialog({ open, onOpenChange }: CreateCompanyDialogProps) {
  const queryClient = useQueryClient();
  const { createCompany, isLoading } = useCompany();
  const { fetchCurrentUser } = useAuth();

  const [name, setName] = useState("");
  const [nit, setNit] = useState("");
  const [economicActivity, setEconomicActivity] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [modules, setModules] = useState<CompanyModules>(DEFAULT_COMPANY_MODULES);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupMeta, setLookupMeta] = useState<LookupMeta | null>(null);

  const resetForm = () => {
    setName("");
    setNit("");
    setEconomicActivity("");
    setEmail("");
    setPhone("");
    setAddress("");
    setModules(DEFAULT_COMPANY_MODULES);
    setLookupMeta(null);
  };

  const toggleModule = (key: keyof CompanyModules, value: boolean) => {
    setModules((prev) => ({ ...prev, [key]: value }));
  };

  const handleLookupNIT = async () => {
    const trimmedNit = nit.trim();
    if (!trimmedNit) {
      toast.error("Ingresa primero el NIT para consultar");
      return;
    }

    setIsLookingUp(true);

    try {
      const result = await lookupCompanyByNIT(trimmedNit);

      if (!result.success || !result.data) {
        toast.error(result.error || "No se pudo consultar el NIT");
        return;
      }

      const { data } = result;
      setNit(data.nit);

      if (!data.found) {
        setLookupMeta(null);
        toast.info(
          "NIT no encontrado en Datos Abiertos. Se calculó el dígito de verificación; completa los datos manualmente.",
        );
        return;
      }

      if (data.name) {
        setName(data.name);
      }

      if (data.economicActivity) {
        setEconomicActivity(data.economicActivity);
      }

      setModules(data.suggestedModules);
      setLookupMeta({
        status: data.status,
        chamberOfCommerce: data.chamberOfCommerce,
        ciiuCode: data.ciiuCode,
      });

      toast.success("Datos autocompletados desde Datos Abiertos (RUES)");
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedNit = nit.trim();

    if (!trimmedName) {
      toast.error("El nombre o razón social es obligatorio");
      return;
    }

    if (!trimmedNit) {
      toast.error("El NIT o identificador fiscal es obligatorio");
      return;
    }

    const result = await createCompany({
      name: trimmedName,
      nit: trimmedNit,
      economicActivity: economicActivity.trim() || undefined,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      enabledModules: modules,
    });

    if (!result.success) {
      toast.error(result.error || "No se pudo crear la empresa");
      return;
    }

    await fetchCurrentUser();
    await queryClient.invalidateQueries();
    toast.success("Empresa creada y activada");
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            Nueva Empresa
          </DialogTitle>
          <DialogDescription>
            Ingresa el NIT para autocompletar desde Datos Abiertos (RUES) o completa los datos manualmente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="company-create-nit">NIT / Identificador fiscal *</Label>
              <div className="flex gap-2">
                <Input
                  id="company-create-nit"
                  value={nit}
                  onChange={(e) => {
                    setNit(e.target.value);
                    setLookupMeta(null);
                  }}
                  placeholder="Ej. 900123456 o 900123456-1"
                  required
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleLookupNIT}
                  disabled={isLookingUp || isLoading || !nit.trim()}
                  className="shrink-0"
                >
                  {isLookingUp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Consultando
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      Consultar NIT
                    </>
                  )}
                </Button>
              </div>
              {lookupMeta ? (
                <div className="rounded-lg border border-primary/25 bg-secondary/40 px-3 py-2 text-xs text-foreground flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-medium">
                      Registro encontrado en Datos Abiertos (RUES)
                      {lookupMeta.status ? ` · Estado: ${lookupMeta.status}` : ""}
                    </p>
                    <p className="text-muted-foreground">
                      {lookupMeta.chamberOfCommerce ? `Cámara: ${lookupMeta.chamberOfCommerce}` : ""}
                      {lookupMeta.chamberOfCommerce && lookupMeta.ciiuCode ? " · " : ""}
                      {lookupMeta.ciiuCode ? `CIIU: ${lookupMeta.ciiuCode}` : ""}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="company-create-name">Nombre o razón social *</Label>
              <Input
                id="company-create-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Mi Empresa S.A.S."
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="company-create-activity">Actividad económica (CIIU)</Label>
              <Input
                id="company-create-activity"
                value={economicActivity}
                onChange={(e) => setEconomicActivity(e.target.value)}
                placeholder="Ej. 3314 - Mantenimiento eléctrico, comercio, consultoría..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company-create-email">Correo electrónico</Label>
              <Input
                id="company-create-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contacto@empresa.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company-create-phone">Teléfono</Label>
              <Input
                id="company-create-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+57 300 000 0000"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="company-create-address">Dirección</Label>
              <Input
                id="company-create-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Dirección principal"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-border">
            <Label className="text-sm font-semibold">Módulos iniciales</Label>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-3">
              <div>
                <p className="text-sm font-medium">Control de inventario y stock</p>
                <p className="text-xs text-muted-foreground">
                  Actívalo si manejas mercancía, repuestos o existencias físicas
                </p>
              </div>
              <Switch
                checked={modules.inventory}
                onCheckedChange={(checked) => toggleModule("inventory", checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-3">
              <div>
                <p className="text-sm font-medium">Cotizaciones</p>
                <p className="text-xs text-muted-foreground">
                  Presupuestos y cotizaciones para tus clientes
                </p>
              </div>
              <Switch
                checked={modules.quotations}
                onCheckedChange={(checked) => toggleModule("quotations", checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-3">
              <div>
                <p className="text-sm font-medium">Contabilidad general</p>
                <p className="text-xs text-muted-foreground">
                  Plan de cuentas, libro diario y reportes financieros
                </p>
              </div>
              <Switch
                checked={modules.accounting}
                onCheckedChange={(checked) => toggleModule("accounting", checked)}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creando..." : "Crear empresa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
