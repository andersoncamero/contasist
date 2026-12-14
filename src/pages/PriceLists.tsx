import { useState } from "react";
import { Pencil, Plus, Search, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MainLayout } from "@/templates/MainLayout";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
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
import { PriceListDialog } from "@/components/organisms/priceLists/PriceListDialog";
import { PriceList } from "@/entities/PriceList";
import { useClient } from "@/useCases/useClient";
import { SavePriceListPayload, usePriceLists } from "@/useCases/usePriceList";
import { useProduct } from "@/useCases/useProduct";

export default function PriceLists() {
  const {
    priceLists,
    isLoading,
    createPriceList,
    updatePriceList,
    deletePriceList,
  } = usePriceLists();
  const { clients } = useClient();
  const { products } = useProduct();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPriceList, setEditingPriceList] = useState<PriceList | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const filteredPriceLists = priceLists.filter((list) => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return true;
    }

    return (
      list.name.toLowerCase().includes(query) ||
      list.code.toLowerCase().includes(query) ||
      list.customerName.toLowerCase().includes(query)
    );
  });

  const handleSave = async (payload: SavePriceListPayload) => {
    const result = editingPriceList
      ? await updatePriceList(editingPriceList.id, payload)
      : await createPriceList(payload);

    if (result.success) {
      toast.success(
        editingPriceList
          ? "Lista de precios actualizada"
          : "Lista de precios creada exitosamente",
      );
      setDialogOpen(false);
      setEditingPriceList(null);
    } else {
      toast.error(result.error || "No se pudo guardar la lista de precios");
    }
  };

  const handleEdit = (list: PriceList) => {
    setEditingPriceList(list);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) {
      return;
    }

    const result = await deletePriceList(deleteId);
    if (result.success) {
      toast.success("Lista de precios eliminada");
    } else {
      toast.error(result.error || "No se pudo eliminar la lista de precios");
    }
    setDeleteId(null);
  };

  return (
    <MainLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Listas de Precios</h1>
          <p className="page-subtitle">
            Gestiona tarifas negociadas por cliente o listas generales
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingPriceList(null);
            setDialogOpen(true);
          }}
          disabled={isLoading}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nueva Lista
        </Button>
      </div>

      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, código o cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="border-2 border-border bg-card rounded-lg overflow-hidden">
        <div className="table-header rounded-t-lg hidden md:flex gap-4">
          <div className="flex-[1.5] text-left">Lista</div>
          <div className="flex-1 text-left">Cliente</div>
          <div className="w-[100px] text-center">Ítems</div>
          <div className="flex-1 text-left">Condiciones</div>
          <div className="w-[100px] text-center">Estado</div>
          <div className="w-[100px] text-right">Acciones</div>
        </div>

        {filteredPriceLists.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Tag className="h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">No hay listas de precios</p>
            <p className="text-muted-foreground">
              Crea una lista para asignar tarifas especiales a tus clientes
            </p>
          </div>
        ) : (
          <div className="divide-y-2 divide-border">
            {filteredPriceLists.map((list) => (
              <div key={list.id}>
                {/* Mobile layout */}
                <div className="md:hidden p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold truncate">{list.name}</p>
                        {list.isDefault ? (
                          <Badge variant="secondary" className="text-[11px]">
                            Predeterminada
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">
                        {list.code}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEdit(list)}
                        disabled={isLoading}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleteId(list.id)}
                        disabled={isLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {list.customerId ? list.customerName : "Lista general"} ·{" "}
                      {list.items.length} ítem(s)
                    </span>
                    <Badge variant={list.isActive ? "secondary" : "outline"}>
                      {list.isActive ? "Activa" : "Inactiva"}
                    </Badge>
                  </div>
                </div>

                {/* Desktop layout */}
                <div className="hidden md:flex gap-4 p-4 items-center transition-colors hover:bg-secondary/40">
                  <div className="flex-[1.5] min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold truncate">{list.name}</p>
                      {list.isDefault ? (
                        <Badge variant="secondary" className="text-[11px]">
                          Predeterminada
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      {list.code}
                    </p>
                  </div>

                  <div className="flex-1 min-w-0">
                    {list.customerId ? (
                      <p className="text-sm font-medium truncate">{list.customerName}</p>
                    ) : (
                      <Badge variant="outline" className="text-xs">
                        General
                      </Badge>
                    )}
                  </div>

                  <div className="w-[100px] text-center text-sm font-semibold">
                    {list.items.length} ítem(s)
                  </div>

                  <div className="flex-1 text-xs text-muted-foreground">
                    Pago {list.paymentTermsDays} días · Vigencia {list.validityMonths} meses
                  </div>

                  <div className="w-[100px] flex justify-center">
                    <Badge variant={list.isActive ? "secondary" : "outline"}>
                      {list.isActive ? "Activa" : "Inactiva"}
                    </Badge>
                  </div>

                  <div className="w-[100px] flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(list)}
                      disabled={isLoading}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setDeleteId(list.id)}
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

      <PriceListDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEditingPriceList(null);
          }
        }}
        priceList={editingPriceList}
        clients={clients}
        products={products}
        isSaving={isLoading}
        onSave={handleSave}
      />

      <AlertDialog open={Boolean(deleteId)} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar lista de precios?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. La lista dejará de aplicarse en nuevas
              cotizaciones.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
