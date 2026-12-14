import { ReactNode, useState } from "react";
import { useLocation } from "react-router-dom";
import { Building2, Plus } from "lucide-react";
import { useAuth } from "@/useCases/auth";
import { useCompany } from "@/useCases/useCompany";
import { CreateCompanyDialog } from "@/components/organisms/company/CreateCompanyDialog";
import { Button } from "@/components/atoms/Button";
import { Sidebar, MobileHeader } from "./Sidebar";

const ROUTES_WITHOUT_COMPANY_GATE = new Set(["/", "/profile", "/settings"]);

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { activeCompanyId, hasLoaded } = useCompany();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const requiresCompanyOnboarding =
    isAuthenticated &&
    hasLoaded &&
    !activeCompanyId &&
    !ROUTES_WITHOUT_COMPANY_GATE.has(location.pathname);

  return (
    <div className="min-h-screen bg-background">
      <MobileHeader />
      <Sidebar />
      <main className="pt-20 md:ml-64 min-h-screen p-4 md:p-8 md:pt-8">
        {requiresCompanyOnboarding ? (
          <div className="max-w-xl mx-auto mt-12 border border-border bg-card rounded-xl p-8 text-center space-y-4 shadow-xs">
            <div className="mx-auto h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold">Primero crea una empresa</h2>
              <p className="text-sm text-muted-foreground">
                Para gestionar clientes, catálogo, cotizaciones, gastos o contabilidad necesitas tener una empresa activa.
              </p>
            </div>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Crear mi primera empresa
            </Button>
          </div>
        ) : (
          children
        )}
      </main>
      <CreateCompanyDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </div>
  );
}
