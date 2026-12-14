import { useState } from "react";
import { Building2, FileText, Package, Plus, TrendingUp, Users } from "lucide-react";
import { MainLayout } from "@/templates/MainLayout";
import { StatCard } from "@/components/organisms/dashboard/StatCard";
import { RecentQuotations } from "@/components/organisms/dashboard/RecentQuotations";
import { CreateCompanyDialog } from "@/components/organisms/company/CreateCompanyDialog";
import { Button } from "@/components/atoms/Button";
import { formatCurrency } from "@/lib/utils";
import { useCompany } from "@/useCases/useCompany";
import { useClient } from "@/useCases/useClient";
import { useProduct } from "@/useCases/useProduct";
import { useQuotation } from "@/useCases/useQuotation";

export const Dashboard = () => {
  const { activeCompanyId, hasLoaded } = useCompany();
  const { clients } = useClient();
  const { products } = useProduct();
  const { quotations } = useQuotation();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const approvedTotal = quotations
    .filter((q) => q.Status === "approved")
    .reduce((sum, q) => sum + q.Total, 0);

  const pendingQuotations = quotations.filter(
    (q) => q.Status === "draft" || q.Status === "sent",
  ).length;

  return (
    <MainLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Resumen general de tu negocio
          </p>
        </div>

        {hasLoaded && !activeCompanyId ? (
          <div className="border border-border bg-card rounded-xl p-8 text-center space-y-4 shadow-xs">
            <div className="mx-auto h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h2 className="text-xl font-bold">Crea tu empresa para comenzar</h2>
              <p className="text-sm text-muted-foreground">
                Configura los datos de tu negocio y elige los módulos que necesitas
                (catálogo, inventario, cotizaciones o contabilidad).
              </p>
            </div>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Crear mi primera empresa
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Clientes"
                value={clients.length}
                icon={Users}
                description="Total registrados"
              />
              <StatCard
                title={
                  <>
                    Productos <br /> Servicios
                  </>
                }
                value={products.length}
                icon={Package}
                description="En catálogo"
              />
              <StatCard
                title="Cotizaciones"
                value={quotations.length}
                icon={FileText}
                description={`${pendingQuotations} pendientes`}
              />
              <StatCard
                title="Aprobadas"
                value={formatCurrency(approvedTotal)}
                icon={TrendingUp}
                description="Total aprobado"
              />
            </div>

            <div>
              <RecentQuotations />
            </div>
          </>
        )}
      </div>

      <CreateCompanyDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </MainLayout>
  );
};
