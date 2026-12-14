import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Eye, EyeOff, LogOut } from "lucide-react";
import { User, UserRole } from "@/entities/User";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Label } from "@/components/atoms/Label";
import { Separator } from "@/components/atoms/Separator";

const MIN_PASSWORD_LENGTH = 6;

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrador",
  ACCOUNTANT: "Contador",
  AUXILIARY: "Auxiliar",
  USER: "Usuario",
};

interface SecurityTabProps {
  user: User;
  isSaving: boolean;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ success: boolean; error?: string }>;
  onLogout: () => Promise<void>;
}

function formatMemberSince(date: Date): string {
  const parsed = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Reciente";
  }

  return parsed.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function SecurityTab({
  user,
  isSaving,
  onChangePassword,
  onLogout,
}: SecurityTabProps) {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!currentPassword) {
      toast.error("Ingresa tu contraseña actual");
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      toast.error(`La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`);
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Las contraseñas nuevas no coinciden");
      return;
    }

    const result = await onChangePassword(currentPassword, newPassword);

    if (!result.success) {
      toast.error(result.error || "No se pudo actualizar la contraseña");
      return;
    }

    toast.success("Contraseña actualizada exitosamente");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleLogout = async () => {
    await onLogout();
    navigate("/auth");
  };

  const inputType = showPasswords ? "text" : "password";

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Cambiar contraseña</h2>
            <p className="text-sm text-muted-foreground">
              Actualiza tu contraseña para mantener tu cuenta segura.
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="text-muted-foreground"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-4 w-4 mr-1.5" />
                Ocultar
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 mr-1.5" />
                Mostrar
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="security-current-password">Contraseña actual</Label>
            <Input
              id="security-current-password"
              type={inputType}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 rounded-lg bg-card"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="security-new-password">Nueva contraseña</Label>
            <Input
              id="security-new-password"
              type={inputType}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="h-11 rounded-lg bg-card"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="security-confirm-password">Confirmar nueva contraseña</Label>
            <Input
              id="security-confirm-password"
              type={inputType}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite la nueva contraseña"
              className="h-11 rounded-lg bg-card"
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isSaving ? "Actualizando..." : "Actualizar contraseña"}
          </Button>
        </div>
      </form>

      <Separator />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-foreground">Información de la cuenta y sesión</h2>

        <div className="rounded-lg border border-border bg-muted/20 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">{user.email}</span>
              <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Miembro desde: {formatMemberSince(user.createdAt)}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            className="rounded-lg text-destructive border-border hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Cerrar sesión
          </Button>
        </div>
      </div>
    </div>
  );
}
