import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  Settings,
  Receipt,
  LogOut,
  Menu,
  Truck,
  CreditCard,
  BookOpen,
  ListTree,
  TrendingUp,
  FileSearch,
  ChevronDown,
  ChevronRight,
  ShoppingCart,
  HelpCircle,
  Boxes,
  Building2,
  Plus,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CompanyModules, DEFAULT_COMPANY_MODULES } from "@/entities/Company";
import { useAuth } from "@/useCases/auth";
import { useActiveCompany, useCompany } from "@/useCases/useCompany";
import { CreateCompanyDialog } from "@/components/organisms/company/CreateCompanyDialog";
import { Button } from "@/components/atoms/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/molecules/Select";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/molecules/Sheet";
import { useState, useEffect } from "react";

type NavItem = {
  name: string;
  href?: string;
  icon: LucideIcon;
  subItems?: Omit<NavItem, "subItems">[];
};

function buildNavigation(modules: CompanyModules): NavItem[] {
  const salesSubItems: Omit<NavItem, "subItems">[] = [
    { name: "Clientes", href: "/clients", icon: Users },
  ];

  if (modules.quotations) {
    salesSubItems.push({ name: "Cotizaciones", href: "/quotations", icon: FileText });
  }

  const items: NavItem[] = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    {
      name: "Ventas",
      icon: ShoppingCart,
      subItems: salesSubItems,
    },
    {
      name: "Catálogo",
      icon: Package,
      subItems: [
        { name: "Productos y Servicios", href: "/products", icon: Package },
        { name: "Listas de Precios", href: "/price-lists", icon: Tag },
      ],
    },
  ];

  if (modules.inventory) {
    items.push({ name: "Inventario", href: "/inventory", icon: Boxes });
  }

  items.push({
    name: "Compras & Gastos",
    icon: Receipt,
    subItems: [
      { name: "Proveedores", href: "/suppliers", icon: Truck },
      { name: "Gastos", href: "/expenses", icon: CreditCard },
    ],
  });

  if (modules.accounting) {
    items.push({
      name: "Contabilidad",
      icon: BookOpen,
      subItems: [
        { name: "Plan de Cuentas", href: "/accounting/chart", icon: ListTree },
        { name: "Libro Diario", href: "/accounting/journal", icon: BookOpen },
        { name: "Balance General", href: "/reports/balance", icon: FileText },
        { name: "Estado de Resultados", href: "/reports/income-statement", icon: TrendingUp },
        { name: "Movimientos Auxiliares", href: "/reports/auxiliary", icon: FileSearch },
      ],
    });
  }

  items.push({ name: "Configuración", href: "/settings", icon: Settings });

  return items;
}

function NavGroup({
  item,
  onNavigate,
  depth = 0,
}: {
  item: NavItem;
  onNavigate?: () => void;
  depth?: number;
}) {
  const location = useLocation();
  const hasActiveChild = item.subItems?.some((child) =>
    location.pathname.startsWith(child.href || ""),
  );
  const isActive = item.href ? location.pathname === item.href : false;

  const [isOpen, setIsOpen] = useState(hasActiveChild || false);

  useEffect(() => {
    if (hasActiveChild) {
      setIsOpen(true);
    }
  }, [hasActiveChild]);

  if (!item.subItems) {
    return (
      <li>
        <Link
          to={item.href!}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all rounded-lg",
            isActive
              ? "bg-accent text-accent-foreground shadow-sm"
              : "bg-transparent text-foreground hover:bg-secondary",
            depth > 0 && "ml-4",
          )}
        >
          <item.icon className="h-5 w-5" />
          {item.name}
        </Link>
      </li>
    );
  }

  return (
    <li className="space-y-1">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full flex items-center justify-between gap-3 px-4 py-3 text-sm font-medium transition-all rounded-lg",
          hasActiveChild && !isOpen
            ? "text-primary bg-accent/50"
            : "bg-transparent text-foreground hover:bg-secondary",
          depth > 0 && "ml-4",
        )}
      >
        <div className="flex items-center gap-3">
          <item.icon className="h-5 w-5" />
          {item.name}
        </div>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 opacity-50" />
        ) : (
          <ChevronRight className="h-4 w-4 opacity-50" />
        )}
      </button>

      {isOpen && (
        <ul className="space-y-2 mt-1 border-border ml-2 pl-2">
          {item.subItems.map((subItem) => (
            <NavGroup
              key={subItem.name}
              item={subItem}
              onNavigate={onNavigate}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { currentUser, isAuthenticated, logout } = useAuth();
  const { companies, activeCompanyId, hasLoaded, fetchCompanies, setActiveCompany, clearCompanies } =
    useCompany();
  const activeCompany = useActiveCompany();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !hasLoaded) {
      fetchCompanies();
    }
  }, [isAuthenticated, hasLoaded, fetchCompanies]);

  const isProfileActive = location.pathname === "/profile";
  const navigation = buildNavigation(activeCompany?.enabledModules ?? DEFAULT_COMPANY_MODULES);

  const handleCompanyChange = (value: string) => {
    const parsedId = Number(value);

    if (!Number.isFinite(parsedId) || parsedId <= 0) {
      return;
    }

    setActiveCompany(parsedId);
    queryClient.invalidateQueries();
  };

  const handleLogout = async () => {
    clearCompanies();
    queryClient.clear();
    await logout();
    navigate("/auth");
  };

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-center px-6 gap-3">
        <img src="/logo-sin.png" alt="ContAsist" className="h-14 w-auto object-contain drop-shadow-md" />
        <span className="text-2xl font-bold tracking-tight text-primary">CONTASIST</span>
      </div>

      <div className="px-4 pt-2 pb-1">
        {companies.length > 0 ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                Empresa activa
              </span>
              <button
                type="button"
                onClick={() => setCreateDialogOpen(true)}
                className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5"
              >
                <Plus className="h-3 w-3" />
                Nueva
              </button>
            </div>
            <Select
              value={activeCompanyId ? String(activeCompanyId) : undefined}
              onValueChange={handleCompanyChange}
            >
              <SelectTrigger className="h-9 bg-card border-border text-xs font-medium rounded-lg">
                <SelectValue placeholder="Seleccionar empresa" />
              </SelectTrigger>
              <SelectContent>
                {companies.map((company) => (
                  <SelectItem key={company.id} value={String(company.id)}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : hasLoaded ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setCreateDialogOpen(true)}
            className="w-full justify-center gap-2 rounded-lg"
          >
            <Plus className="h-4 w-4" />
            Crear empresa
          </Button>
        ) : null}
      </div>

      <nav className="mt-4 px-4 flex-1 overflow-y-auto mb-4 scrollbar-hide">
        <ul className="space-y-2">
          {navigation.map((item) => (
            <NavGroup key={item.name} item={item} onNavigate={onNavigate} />
          ))}
        </ul>
      </nav>

      <div className="p-4 space-y-3 mt-auto shrink-0 bg-transparent">
        {currentUser && (
          <Link
            to="/profile"
            onClick={onNavigate}
            className={cn(
              "border p-3 rounded-lg flex items-center gap-3 transition-colors group",
              isProfileActive
                ? "border-primary/50 bg-secondary/50"
                : "border-border bg-muted/50 hover:bg-secondary/60 hover:border-primary/30",
            )}
          >
            <div className="h-10 w-10 flex-shrink-0 bg-primary/10 rounded-full overflow-hidden flex items-center justify-center">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-primary font-bold">
                  {currentUser.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="overflow-hidden flex-1 min-w-0">
              <p className="text-xs font-medium text-muted-foreground">USUARIO</p>
              <p className="text-sm font-bold truncate">{currentUser.name}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
          </Link>
        )}
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="w-full justify-center gap-2 border-border/50 shadow-sm"
            onClick={() => {}}
          >
            <HelpCircle className="h-4 w-4" />
            Ayuda
          </Button>
          <Button
            variant="outline"
            className="w-full justify-center gap-2 border-border/50 shadow-sm text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Salir
          </Button>
        </div>
      </div>

      <CreateCompanyDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </>
  );
}

export function MobileHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 border-b-2 border-border bg-background flex items-center px-4 md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon">
            <Menu className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0 flex flex-col bg-background">
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex items-center justify-center gap-2 ml-3">
        <img src="/logo.png" alt="ContAsist" className="h-16 w-auto object-contain drop-shadow-md" />
        <span className="text-xl font-bold text-primary">CONTASIST</span>
      </div>
    </header>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-border bg-background hidden md:flex md:flex-col">
      <SidebarContent />
    </aside>
  );
}
