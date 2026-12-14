import { useState } from "react";
import { Plus, Search, Pencil, Trash2, Building2 } from "lucide-react";
import { MainLayout } from "@/templates/MainLayout";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ClientDialog } from "@/components/organisms/clients/ClientDialog";
import { formatShortDate } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/molecules/AlertDialog";
import { Client } from "@/entities/Client";
import { useClient } from "@/useCases/useClient";
import { toast } from "sonner";

export default function Clients() {
  const {
    clients,
    addClient,
    updateClient,
    deleteClient,
    isLoading,
  } = useClient();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);



  const filteredClients = clients.filter((client) => {
    const query = search.toLowerCase();

    return (
      client.Name?.toLowerCase().includes(query) ||
      client.Email?.toLowerCase().includes(query) ||
      client.Company?.toLowerCase().includes(query) ||
      client.TaxID?.toLowerCase().includes(query) ||
      client.Contacts?.some(
        (contact) =>
          contact.name.toLowerCase().includes(query) ||
          contact.email.toLowerCase().includes(query) ||
          contact.role?.toLowerCase().includes(query),
      )
    );
  });

  const handleSave = async (data: Omit<Client, "ID" | "CreatedAt">) => {
    if (editingClient) {
      const result = await updateClient(editingClient.ID, data);

      if (result.success) {
        toast.success("Cliente actualizado exitosamente");
      } else {
        toast.error(result.error || "Error al actualizar el cliente");
      }
    } else {
      const result = await addClient(data);
      if (result.success) {
        toast.success("Cliente creado exitosamente");
      } else {
        toast.error(result.error || "Error al crear cliente");
      }
    }
    setDialogOpen(false);
    setEditingClient(null);
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setDialogOpen(true);
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteClient(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <MainLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-subtitle">
            Gestiona tu base de clientes
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} disabled={isLoading}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Cliente
        </Button>
      </div>

      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, email o empresa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="border-2 border-border bg-card rounded-lg overflow-hidden">
        <div className="table-header rounded-t-lg hidden md:flex gap-4">
          <div className="flex-1 flex items-center justify-start text-left">Empresa</div>
          <div className="flex-1 flex items-center justify-start text-left">Contacto</div>
          <div className="flex-1 flex items-center justify-start text-left">Correo / Teléfono</div>
          <div className="flex-1 flex items-center justify-start text-left">Tipo</div>
          <div className="w-[100px] flex items-center justify-end text-right">Acciones</div>
        </div>

        {filteredClients.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">No hay clientes</p>
            <p className="text-muted-foreground">
              Agrega tu primer cliente para comenzar
            </p>
          </div>
        ) : (
          <div className="divide-y-2 divide-border">
            {filteredClients.map((client) => (
              <div key={client.ID}>

                <div className="md:hidden p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate">{client.Company || client.Name}</p>
                      <p className="text-sm text-muted-foreground">
                        Desde {formatShortDate(client.CreatedAt)}
                        {client.TaxID ? ` · NIT ${client.TaxID}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-2 ml-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEdit(client)}
                        disabled={isLoading}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleteId(client.ID)}
                        disabled={isLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="text-sm space-y-1 mt-2">
                    {client.Company && client.Name && client.Company !== client.Name ? (
                      <p className="font-medium">Contacto: {client.Name}</p>
                    ) : null}
                    <p>{client.Email}</p>
                    <p className="text-muted-foreground">{client.Phone}</p>
                    <div className="flex flex-wrap gap-2 justify-between items-center text-xs mt-2">
                      <span className="bg-muted px-2 py-1 rounded text-muted-foreground capitalize">
                        Persona {client.PersonType || "Jurídica"}
                      </span>
                      {(client.Contacts?.length ?? 0) > 1 ? (
                        <Badge variant="secondary">
                          +{client.Contacts!.length - 1} contacto(s)
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="hidden md:flex gap-4 p-4 transition-colors hover:bg-secondary/40">
                  <div className="flex-1 flex flex-col justify-center items-start text-left">
                    <p className="font-bold">{client.Company || client.Name}</p>
                    <p className="text-sm text-muted-foreground">
                      Desde {formatShortDate(client.CreatedAt)}
                      {client.TaxID ? ` · NIT ${client.TaxID}` : ""}
                    </p>
                  </div>

                  <div className="flex-1 flex flex-col justify-center items-start text-left">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium">{client.Name || "—"}</p>
                      {(client.Contacts?.length ?? 0) > 1 ? (
                        <Badge variant="secondary">
                          +{client.Contacts!.length - 1} contacto(s)
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col justify-center items-start text-left">
                    <p className="text-sm">{client.Email}</p>
                    <p className="text-sm text-muted-foreground">{client.Phone}</p>
                  </div>

                  <div className="flex-1 flex flex-col justify-center items-start text-left">
                    <span className="text-sm capitalize px-2 py-1 rounded-full bg-primary/10 text-primary">
                      Persona {client.PersonType || 'jurídica'}
                    </span>
                  </div>

                  <div className="w-[100px] flex gap-2 justify-end items-center">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(client)}
                      disabled={isLoading}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setDeleteId(client.ID)}
                      disabled={isLoading}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ClientDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingClient(null);
        }}
        client={editingClient}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El cliente será eliminado
              permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
