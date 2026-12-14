import React, { useState } from "react";
import { toast } from "sonner";
import { UserPreferences } from "@/entities/User";
import { useUserPreferences } from "@/useCases/useUserPreferences";
import { Button } from "@/components/atoms/Button";
import { Label } from "@/components/atoms/Label";
import { Separator } from "@/components/atoms/Separator";
import { Switch } from "@/components/atoms/Switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/molecules/Select";

export function PreferencesTab() {
  const { preferences, updatePreferences, resetPreferences } = useUserPreferences();
  const [draft, setDraft] = useState<UserPreferences>(preferences);

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    updatePreferences(draft);
    toast.success("Preferencias guardadas");
  };

  const handleReset = () => {
    resetPreferences();
    const freshDefaults = useUserPreferences.getState().preferences;
    setDraft(freshDefaults);
    toast.success("Preferencias restablecidas");
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Notificaciones</h2>
          <p className="text-sm text-muted-foreground">
            Controla qué avisos deseas recibir en tu cuenta.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-4">
            <div className="space-y-0.5 pr-4">
              <Label htmlFor="pref-email-notifications" className="text-sm font-medium">
                Notificaciones por correo
              </Label>
              <p className="text-xs text-muted-foreground">
                Recibe resúmenes de actividad y avisos administrativos importantes.
              </p>
            </div>
            <Switch
              id="pref-email-notifications"
              checked={draft.emailNotifications}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, emailNotifications: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-4">
            <div className="space-y-0.5 pr-4">
              <Label htmlFor="pref-quotation-alerts" className="text-sm font-medium">
                Alertas de cotizaciones y vencimientos
              </Label>
              <p className="text-xs text-muted-foreground">
                Notificaciones cuando una cotización esté próxima a vencer o cambie de estado.
              </p>
            </div>
            <Switch
              id="pref-quotation-alerts"
              checked={draft.quotationAlerts}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, quotationAlerts: checked }))
              }
            />
          </div>
        </div>
      </div>

      <Separator />

      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Configuración regional</h2>
          <p className="text-sm text-muted-foreground">
            Define cómo prefieres visualizar idioma, moneda y fechas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="pref-language">Idioma</Label>
            <Select
              value={draft.language}
              onValueChange={(value: UserPreferences["language"]) =>
                setDraft((prev) => ({ ...prev, language: value }))
              }
            >
              <SelectTrigger id="pref-language" className="h-11 rounded-lg bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="es">Español</SelectItem>
                <SelectItem value="en">Inglés</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pref-currency">Moneda predeterminada</Label>
            <Select
              value={draft.currency}
              onValueChange={(value: UserPreferences["currency"]) =>
                setDraft((prev) => ({ ...prev, currency: value }))
              }
            >
              <SelectTrigger id="pref-currency" className="h-11 rounded-lg bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="COP">COP — Pesos colombianos</SelectItem>
                <SelectItem value="USD">USD — Dólares</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pref-date-format">Formato de fecha</Label>
            <Select
              value={draft.dateFormat}
              onValueChange={(value: UserPreferences["dateFormat"]) =>
                setDraft((prev) => ({ ...prev, dateFormat: value }))
              }
            >
              <SelectTrigger id="pref-date-format" className="h-11 rounded-lg bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="outline" onClick={handleReset} className="rounded-lg">
          Restablecer
        </Button>
        <Button
          type="submit"
          className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          Guardar preferencias
        </Button>
      </div>
    </form>
  );
}
