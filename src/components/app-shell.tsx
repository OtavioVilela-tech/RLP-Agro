"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Plus,
  Settings,
  Sprout,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { NAV_ITEMS, type NavItem } from "@/lib/navigation";
import { ROLE_LABELS, hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { Farm, FarmPermissions, FarmRole, Profile } from "@/types/database";
import type { FarmMembershipSummary } from "@/lib/farm-context";
import { signOutAction, switchActiveFarmAction } from "@/app/(app)/actions";

const ICON_MAP: Record<NavItem["icon"], React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  map: MapPin,
  sprout: Sprout,
  wallet: Wallet,
  "trending-up": TrendingUp,
  package: Package,
  users: Users,
  "file-bar-chart": FileBarChart2,
  settings: Settings,
};

interface AppShellProps {
  children: React.ReactNode;
  profile: Profile;
  activeFarm: Farm;
  role: FarmRole;
  permissions: FarmPermissions;
  farms: FarmMembershipSummary[];
}

export function AppShell({
  children,
  profile,
  activeFarm,
  role,
  permissions,
  farms,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [farmMenuOpen, setFarmMenuOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (!item.requiredPermission) return true;
    return hasPermission(role, permissions, item.requiredPermission);
  });

  async function handleSwitchFarm(farmId: string) {
    if (farmId === activeFarm.id) {
      setFarmMenuOpen(false);
      return;
    }
    setSwitching(true);
    try {
      await switchActiveFarmAction(farmId);
      setFarmMenuOpen(false);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-nav text-white">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
          <BrandLogo light />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden inline-flex size-touch items-center justify-center rounded-control text-white/80 hover:bg-white/10 cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active farm selector */}
      <div className="px-4 pt-4 pb-2 relative">
        <button
          type="button"
          onClick={() => setFarmMenuOpen((v) => !v)}
          disabled={switching}
          className="w-full flex items-center justify-between gap-2 rounded-card bg-white/10 hover:bg-white/15 border border-white/10 px-3 py-2.5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-body font-semibold text-white">
                {activeFarm.name}
              </p>
              <p className="truncate text-caption text-nav-muted">
                {activeFarm.city && activeFarm.state
                  ? `${activeFarm.city}/${activeFarm.state}`
                  : ROLE_LABELS[role]}
              </p>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-white/70 transition-transform",
              farmMenuOpen && "rotate-180"
            )}
          />
        </button>

        {farmMenuOpen && (
          <div className="mt-1.5 rounded-card border border-white/15 bg-nav-raised p-1.5 shadow-lg">
            <p className="px-2.5 py-1 text-caption font-semibold uppercase tracking-wider text-nav-muted">
              Propriedades vinculadas
            </p>
            <div className="space-y-0.5 max-h-48 overflow-y-auto">
              {farms.map((item) => (
                <button
                  key={item.farm.id}
                  type="button"
                  onClick={() => handleSwitchFarm(item.farm.id)}
                  className={cn(
                    "w-full flex min-h-touch items-center justify-between rounded-control px-3 py-2 text-left text-body transition-colors cursor-pointer",
                    item.farm.id === activeFarm.id
                      ? "bg-brand text-white font-semibold"
                      : "text-white/85 hover:bg-white/10"
                  )}
                >
                  <span className="truncate">{item.farm.name}</span>
                  <span className="ml-2 shrink-0 text-caption opacity-75">
                    {ROLE_LABELS[item.role]}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-1.5 border-t border-white/10 pt-1.5">
              <Link
                href="/onboarding?new=1"
                onClick={() => {
                  setFarmMenuOpen(false);
                  setMobileOpen(false);
                }}
                className="flex min-h-touch items-center gap-2 rounded-control px-3 py-2 text-body font-medium text-nav-muted hover:bg-white/10"
              >
                <Plus className="size-4" />
                Cadastrar nova propriedade
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = ICON_MAP[item.icon];
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group flex min-h-touch items-center justify-between rounded-control px-3 py-2.5 text-body font-medium transition-colors",
                isActive
                  ? "bg-brand text-white shadow-xs"
                  : "text-nav-muted hover:bg-white/10 hover:text-white"
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    "size-5 shrink-0",
                    isActive
                      ? "text-white"
                      : "text-nav-muted group-hover:text-white"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.phaseBadge && (
                <span
                  className={cn(
                    "ml-2 shrink-0 rounded-full px-2 py-0.5 text-caption font-medium",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white/10 text-nav-muted"
                  )}
                >
                  {item.phaseBadge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-body font-semibold text-white">
              {profile.full_name}
            </p>
            <p className="truncate text-caption text-nav-muted">
              {ROLE_LABELS[role]} • {profile.email}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              title="Sair da conta"
              aria-label="Sair da conta"
              className="inline-flex size-touch items-center justify-center rounded-control text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="size-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Fixed desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-72 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 flex-col lg:pl-72 min-w-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex size-touch items-center justify-center rounded-control text-brand-strong hover:bg-brand-soft cursor-pointer"
            aria-label="Abrir menu"
          >
            <Menu className="size-6" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-body font-bold text-brand-strong">
              {activeFarm.name}
            </span>
          </div>
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-caption font-semibold text-brand-strong">
            {ROLE_LABELS[role]}
          </span>
        </header>

        {/* Desktop subtle top context bar */}
        <header className="hidden lg:flex items-center justify-between border-b border-line bg-white/80 backdrop-blur-xs px-8 py-3.5">
          <div className="flex items-center gap-2 text-caption text-ink-muted">
            <span className="inline-block h-2 w-2 rounded-full bg-brand" />
            <span>
              Propriedade ativa:{" "}
              <strong className="font-semibold text-brand-strong">
                {activeFarm.name}
              </strong>
            </span>
            {activeFarm.city && (
              <span>
                • {activeFarm.city}
                {activeFarm.state ? `/${activeFarm.state}` : ""}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-caption text-ink-muted">
            <span className="rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand-strong">
              Perfil: {ROLE_LABELS[role]}
            </span>
            <span className="rounded-full bg-coffee-soft px-2.5 py-1 font-medium text-coffee">
              Cafeicultura
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
