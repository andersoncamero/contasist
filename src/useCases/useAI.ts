import { apiFetch, formatApiErrorMessage } from "@/services/apiConfig";

export interface GenerateItemDescriptionPayload {
  name: string;
  isService: boolean;
  category?: string;
  packageUnit?: string;
  attributes?: Record<string, string>;
  companyName?: string;
  companyActivity?: string;
}

export interface GenerateItemDescriptionResult {
  success: boolean;
  description?: string;
  model?: string;
  error?: string;
}

export async function generateItemDescription(
  payload: GenerateItemDescriptionPayload,
  signal?: AbortSignal,
): Promise<GenerateItemDescriptionResult> {
  try {
    const response = await apiFetch("/ai/generate-item-description", {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
    });

    if (!response.ok) {
      let rawError = "";
      try {
        const data = (await response.json()) as {
          message?: string;
          error?: string;
        };
        rawError = data.message || data.error || "";
      } catch {
        rawError = "";
      }

      if (rawError === "ai service error") {
        return {
          success: false,
          error: "No se pudo generar la descripción con IA en este momento",
        };
      }

      return {
        success: false,
        error: formatApiErrorMessage(rawError, "No se pudo generar la descripción con IA"),
      };
    }

    const data = (await response.json()) as {
      description?: string;
      model?: string;
    };

    const description = data.description?.trim() || "";
    if (!description) {
      return {
        success: false,
        error: "La IA no devolvió una descripción válida",
      };
    }

    return {
      success: true,
      description,
      model: data.model,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { success: false };
    }

    return {
      success: false,
      error: "No se pudo conectar con el servidor",
    };
  }
}
