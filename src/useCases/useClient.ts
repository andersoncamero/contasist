import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Client, ClientContact } from "@/entities/Client";
import { apiFetch, formatApiErrorMessage } from "@/services/apiConfig";
import { useCompany } from "@/useCases/useCompany";

interface ApiClientContact {
  id?: number;
  ID?: number;
  name?: string;
  Name?: string;
  role?: string;
  Role?: string;
  email?: string;
  Email?: string;
  phone?: string;
  Phone?: string;
  isPrimary?: boolean;
  IsPrimary?: boolean;
}

interface ApiClientResponse {
  id?: number;
  ID?: number;
  name?: string;
  Name?: string;
  email?: string;
  Email?: string;
  phone?: string;
  Phone?: string;
  personType?: "natural" | "juridica";
  PersonType?: "natural" | "juridica";
  company?: string;
  Company?: string;
  address?: string;
  Address?: string;
  taxId?: string;
  TaxID?: string;
  contacts?: ApiClientContact[];
  Contacts?: ApiClientContact[];
  createdAt?: string;
  created_at?: string;
}

function mapApiContact(api: ApiClientContact): ClientContact {
  return {
    id: api.id ?? api.ID,
    name: api.name ?? api.Name ?? "",
    role: api.role ?? api.Role ?? "",
    email: api.email ?? api.Email ?? "",
    phone: api.phone ?? api.Phone ?? "",
    isPrimary: Boolean(api.isPrimary ?? api.IsPrimary),
  };
}

const mapApiClient = (apiClient: ApiClientResponse): Client => {
  const name = apiClient.name ?? apiClient.Name ?? "";
  const email = apiClient.email ?? apiClient.Email ?? "";
  const phone = apiClient.phone ?? apiClient.Phone ?? "";
  const rawContacts = apiClient.contacts ?? apiClient.Contacts;

  const contacts: ClientContact[] =
    Array.isArray(rawContacts) && rawContacts.length > 0
      ? rawContacts.map(mapApiContact)
      : name
        ? [{ name, role: "", email, phone, isPrimary: true }]
        : [];

  return {
    ID: apiClient.id ?? apiClient.ID ?? 0,
    Name: name,
    Email: email,
    Phone: phone,
    PersonType: apiClient.personType ?? apiClient.PersonType,
    Company: apiClient.company ?? apiClient.Company,
    Address: apiClient.address ?? apiClient.Address,
    TaxID: apiClient.taxId ?? apiClient.TaxID,
    Contacts: contacts,
    CreatedAt: new Date(apiClient.createdAt || apiClient.created_at || Date.now()),
  };
};

function serializeClientPayload(client: Partial<Client>) {
  const contacts = client.Contacts?.map((contact) => ({
    name: contact.name.trim(),
    role: contact.role?.trim() || "",
    email: contact.email.trim(),
    phone: contact.phone.trim(),
    isPrimary: contact.isPrimary,
  }));

  return {
    name: client.Name?.trim(),
    email: client.Email?.trim(),
    phone: client.Phone?.trim(),
    personType: client.PersonType,
    company: client.Company?.trim() ?? "",
    address: client.Address?.trim() ?? "",
    taxId: client.TaxID?.trim() ?? "",
    contacts,
  };
}

const fetchClientsApi = async (): Promise<Client[]> => {
  const response = await apiFetch("/clients");
  if (!response.ok) throw new Error("Error al obtener clientes");
  const data: ApiClientResponse[] = await response.json();
  return Array.isArray(data) ? data.map(mapApiClient) : [];
};

const addClientApi = async (client: Omit<Client, "ID" | "CreatedAt">) => {
  const response = await apiFetch("/clients", {
    method: "POST",
    body: JSON.stringify(serializeClientPayload(client)),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, "Error al crear cliente"));
  }
  return response.json();
};

const updateClientApi = async ({ id, data }: { id: number; data: Partial<Client> }) => {
  const response = await apiFetch(`/clients/${id}`, {
    method: "PUT",
    body: JSON.stringify(serializeClientPayload(data)),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, "Error al actualizar cliente"));
  }
  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

const deleteClientApi = async (id: number) => {
  const response = await apiFetch(`/clients/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiErrorMessage(errorData.message, "Error al eliminar cliente"));
  }
  if (response.status === 204) return {};
  return response.json().catch(() => ({}));
};

export const useClient = () => {
  const queryClient = useQueryClient();
  const activeCompanyId = useCompany((state) => state.activeCompanyId);

  const query = useQuery({
    queryKey: ["clients", activeCompanyId],
    queryFn: fetchClientsApi,
    enabled: Boolean(activeCompanyId),
  });

  const addMutation = useMutation({
    mutationFn: addClientApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateClientApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteClientApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  const addClient = async (client: Omit<Client, "ID" | "CreatedAt">) => {
    try {
      await addMutation.mutateAsync(client);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const updateClient = async (id: number, data: Partial<Client>) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const deleteClient = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  return {
    clients: query.data || [],
    isLoading:
      query.isLoading ||
      addMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending,
    error: query.error ? (query.error as Error).message : null,
    fetchClients: async () => {
      await query.refetch();
    },
    addClient,
    updateClient,
    deleteClient,
  };
};
