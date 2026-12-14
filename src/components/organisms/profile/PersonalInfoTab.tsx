import React, { useState } from "react";
import { toast } from "sonner";
import { User } from "@/entities/User";
import { UpdateProfilePayload } from "@/useCases/auth";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Label } from "@/components/atoms/Label";
import { Separator } from "@/components/atoms/Separator";
import { ProfilePhotoSection } from "./ProfilePhotoSection";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ProfileDraft {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
}

interface PersonalInfoTabProps {
  user: User;
  isSaving: boolean;
  onUpdateProfile: (payload: UpdateProfilePayload) => Promise<{ success: boolean; error?: string }>;
}

function splitDisplayName(user: User): { firstName: string; lastName: string } {
  const existingFirst = user.firstName?.trim() || "";
  const existingLast = user.lastName?.trim() || "";

  if (existingFirst || existingLast) {
    return { firstName: existingFirst, lastName: existingLast };
  }

  const parts = user.name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return { firstName: "", lastName: "" };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function createDraftFromUser(user: User): ProfileDraft {
  const { firstName, lastName } = splitDisplayName(user);

  return {
    firstName,
    lastName,
    email: user.email,
    phone: user.phone ?? "",
    location: user.location ?? "",
  };
}

export function PersonalInfoTab({ user, isSaving, onUpdateProfile }: PersonalInfoTabProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(() => createDraftFromUser(user));

  const displayValues = isEditing ? draft : createDraftFromUser(user);
  const fieldClassName = isEditing
    ? "h-11 rounded-lg bg-card border-input text-foreground focus-visible:ring-primary"
    : "h-11 rounded-lg bg-muted/35 border-border/80 text-foreground cursor-default focus-visible:ring-0 focus-visible:ring-offset-0";

  const handleStartEdit = () => {
    setDraft(createDraftFromUser(user));
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(createDraftFromUser(user));
    setIsEditing(false);
  };

  const updateField = (field: keyof ProfileDraft, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleAvatarChange = async (avatarUrl: string) => {
    const current = createDraftFromUser(user);

    return onUpdateProfile({
      ...current,
      avatarUrl,
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedFirst = draft.firstName.trim();
    const trimmedLast = draft.lastName.trim();
    const trimmedEmail = draft.email.trim();

    if (!trimmedFirst) {
      toast.error("El nombre es obligatorio");
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      toast.error("Ingresa un correo electrónico válido");
      return;
    }

    const result = await onUpdateProfile({
      firstName: trimmedFirst,
      lastName: trimmedLast,
      name: `${trimmedFirst} ${trimmedLast}`.trim(),
      email: trimmedEmail,
      phone: draft.phone.trim(),
      location: draft.location.trim(),
    });

    if (!result.success) {
      toast.error(result.error || "No se pudo actualizar el perfil");
      return;
    }

    toast.success("Perfil actualizado exitosamente");
    setIsEditing(false);
  };

  return (
    <div className="space-y-8">
      <ProfilePhotoSection
        name={user.name}
        avatarUrl={user.avatarUrl}
        isDisabled={isSaving}
        onAvatarChange={handleAvatarChange}
      />

      <Separator />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Información personal</h2>

          {isEditing ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={handleCancelEdit}
                disabled={isSaving}
                className="rounded-lg"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSaving ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="link"
              onClick={handleStartEdit}
              className="text-primary font-semibold px-0 hover:no-underline hover:text-primary/80"
            >
              Editar
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="profile-first-name" className="text-sm font-medium text-foreground/80">
              Nombre
            </Label>
            <Input
              id="profile-first-name"
              value={displayValues.firstName}
              onChange={(e) => updateField("firstName", e.target.value)}
              readOnly={!isEditing}
              placeholder="Tu nombre"
              className={fieldClassName}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-last-name" className="text-sm font-medium text-foreground/80">
              Apellido
            </Label>
            <Input
              id="profile-last-name"
              value={displayValues.lastName}
              onChange={(e) => updateField("lastName", e.target.value)}
              readOnly={!isEditing}
              placeholder="Tu apellido"
              className={fieldClassName}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-email" className="text-sm font-medium text-foreground/80">
              Correo electrónico
            </Label>
            <Input
              id="profile-email"
              type="email"
              value={displayValues.email}
              onChange={(e) => updateField("email", e.target.value)}
              readOnly={!isEditing}
              placeholder="correo@ejemplo.com"
              className={fieldClassName}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone" className="text-sm font-medium text-foreground/80">
              Teléfono
            </Label>
            <Input
              id="profile-phone"
              value={displayValues.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              readOnly={!isEditing}
              placeholder="+57 300 000 0000"
              className={fieldClassName}
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="profile-location" className="text-sm font-medium text-foreground/80">
              Ubicación
            </Label>
            <Input
              id="profile-location"
              value={displayValues.location}
              onChange={(e) => updateField("location", e.target.value)}
              readOnly={!isEditing}
              placeholder="Bogotá, Colombia"
              className={fieldClassName}
            />
          </div>
        </div>
      </form>
    </div>
  );
}
