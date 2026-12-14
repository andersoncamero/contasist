import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/atoms/Button";

const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;
const MAX_AVATAR_DIMENSION_PX = 512;
const JPEG_EXPORT_QUALITY = 0.88;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png"];

interface ProfilePhotoSectionProps {
  name: string;
  avatarUrl?: string;
  isDisabled?: boolean;
  onAvatarChange: (avatarUrl: string) => Promise<{ success: boolean; error?: string }>;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "U";
  }

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.onload = () => {
      const image = new Image();

      image.onerror = () => reject(new Error("El archivo no es una imagen válida"));
      image.onload = () => {
        const maxSide = Math.max(image.width, image.height);
        const scale = maxSide > MAX_AVATAR_DIMENSION_PX ? MAX_AVATAR_DIMENSION_PX / maxSide : 1;
        const targetWidth = Math.max(1, Math.round(image.width * scale));
        const targetHeight = Math.max(1, Math.round(image.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("No se pudo procesar la imagen"));
          return;
        }

        context.drawImage(image, 0, 0, targetWidth, targetHeight);
        const outputMime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outputMime, JPEG_EXPORT_QUALITY));
      };

      image.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

export function ProfilePhotoSection({
  name,
  avatarUrl,
  isDisabled = false,
  onAvatarChange,
}: ProfilePhotoSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const isBusy = isDisabled || isProcessing;
  const initials = getUserInitials(name);

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Formato no permitido. Usa una imagen JPG o PNG.");
      return;
    }

    if (file.size > MAX_AVATAR_FILE_BYTES) {
      toast.error("La imagen supera el tamaño máximo de 5MB.");
      return;
    }

    setIsProcessing(true);

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const result = await onAvatarChange(dataUrl);

      if (result.success) {
        toast.success("Foto de perfil actualizada");
        return;
      }

      toast.error(result.error || "No se pudo guardar la foto de perfil");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo procesar la imagen";
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!avatarUrl) {
      return;
    }

    setIsProcessing(true);

    try {
      const result = await onAvatarChange("");

      if (result.success) {
        toast.success("Foto de perfil eliminada");
        return;
      }

      toast.error(result.error || "No se pudo eliminar la foto de perfil");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-6">
      <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-border bg-secondary flex items-center justify-center shrink-0 shadow-xs">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-2xl font-bold text-primary select-none">{initials}</span>
        )}
      </div>

      <div className="space-y-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">Foto de perfil</h2>
          <p className="text-sm text-muted-foreground">
            Sube una nueva foto de perfil. JPG o PNG, máx. 5MB.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleFileSelected}
          className="hidden"
          aria-label="Seleccionar foto de perfil"
        />

        <div className="flex items-center gap-3 pt-1">
          <Button
            type="button"
            onClick={handleTriggerUpload}
            disabled={isBusy}
            className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isProcessing ? "Subiendo..." : "Subir foto"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={handleRemovePhoto}
            disabled={isBusy || !avatarUrl}
            className="rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            Eliminar
          </Button>
        </div>
      </div>
    </div>
  );
}
