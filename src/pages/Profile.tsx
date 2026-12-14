import { useEffect, useState } from "react";
import { Settings as SettingsIcon, Shield, User as UserIcon } from "lucide-react";
import { MainLayout } from "@/templates/MainLayout";
import { useAuth } from "@/useCases/auth";
import { PersonalInfoTab } from "@/components/organisms/profile/PersonalInfoTab";
import { PreferencesTab } from "@/components/organisms/profile/PreferencesTab";
import { SecurityTab } from "@/components/organisms/profile/SecurityTab";
import { cn } from "@/lib/utils";

type ProfileTabKey = "personal" | "preferences" | "security";

interface ProfileTabDefinition {
  key: ProfileTabKey;
  label: string;
  icon: typeof UserIcon;
}

const PROFILE_TABS: readonly ProfileTabDefinition[] = [
  { key: "personal", label: "Información personal", icon: UserIcon },
  { key: "preferences", label: "Preferencias", icon: SettingsIcon },
  { key: "security", label: "Seguridad", icon: Shield },
];

export const Profile = () => {
  const {
    currentUser,
    isLoading,
    fetchCurrentUser,
    updateProfile,
    changePassword,
    logout,
  } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTabKey>("personal");

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  return (
    <MainLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>
        <p className="mt-1 text-muted-foreground">
          Administra tu información personal, preferencias y seguridad de tu cuenta
        </p>
      </div>

      <div className="max-w-5xl mx-auto bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div
          role="tablist"
          aria-label="Secciones del perfil"
          className="grid grid-cols-3 border-b border-border bg-card"
        >
          {PROFILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex items-center justify-center gap-2 py-4 px-3 text-sm transition-colors border-b-2 -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "text-primary border-primary font-semibold"
                    : "text-muted-foreground border-transparent font-medium hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6 md:p-8">
          {!currentUser ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Cargando información del perfil...
            </div>
          ) : null}

          {currentUser && activeTab === "personal" ? (
            <PersonalInfoTab
              user={currentUser}
              isSaving={isLoading}
              onUpdateProfile={updateProfile}
            />
          ) : null}

          {currentUser && activeTab === "preferences" ? <PreferencesTab /> : null}

          {currentUser && activeTab === "security" ? (
            <SecurityTab
              user={currentUser}
              isSaving={isLoading}
              onChangePassword={changePassword}
              onLogout={logout}
            />
          ) : null}
        </div>
      </div>
    </MainLayout>
  );
};
