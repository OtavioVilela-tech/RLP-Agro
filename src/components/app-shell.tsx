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
    <div className="flex h-full flex-col bg-[#183D2B] text-white">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
          <BrandLogo light />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-white/80 hover:bg-white/10 cursor-pointer"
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
          className="w-full flex items-center justify-between gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 px-3 py-2.5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#287A4B] text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {activeFarm.name}
              </p>
              <p className="truncate text-[11px] text-[#E8F2EA]/75">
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
          <div className="mt-1.5 rounded-xl border border-white/15 bg-[#122F21] p-1.5 shadow-lg">
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E8F2EA]/60">
              Propriedades vinculadas
            </p>
            <div className="space-y-0.5 max-h-48 overflow-y-auto">
              {farms.map((item) => (
                <button
                  key={item.farm.id}
                  type="button"
                  onClick={() => handleSwitchFarm(item.farm.id)}
                  className={cn(
                    "w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                    item.farm.id === activeFarm.id
                      ? "bg-[#287A4B] text-white font-semibold"
                      : "text-white/85 hover:bg-white/10"
                  )}
                >
                  <span className="truncate">{item.farm.name}</span>
                  <span className="ml-2 shrink-0 text-[10px] opacity-75">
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
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#E8F2EA] hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" />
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
                "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#287A4B] text-white shadow-xs"
                  : "text-[#E8F2EA]/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive
                      ? "text-white"
                      : "text-[#E8F2EA]/70 group-hover:text-white"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.phaseBadge && (
                <span
                  className={cn(
                    "ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white/10 text-[#E8F2EA]/70"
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
            <p className="truncate text-sm font-semibold text-white">
              {profile.full_name}
            </p>
            <p className="truncate text-xs text-[#E8F2EA]/70">
              {ROLE_LABELS[role]} • {profile.email}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              title="Sair da conta"
              className="rounded-lg p-2 text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7F5]">
      {/* Fixed desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-72 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#183D2B]/50 backdrop-blur-[1px]"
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
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#DCE4DE] bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-[#183D2B] hover:bg-[#E8F2EA] cursor-pointer"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-sm font-bold text-[#183D2B]">
              {activeFarm.name}
            </span>
          </div>
          <span className="rounded-full bg-[#E8F2EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#183D2B]">
            {ROLE_LABELS[role]}
          </span>
        </header>

        {/* Desktop subtle top context bar */}
        <header className="hidden lg:flex items-center justify-between border-b border-[#DCE4DE] bg-white/80 backdrop-blur-xs px-8 py-3.5">
          <div className="flex items-center gap-2 text-xs text-[#747D76]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#287A4B]" />
            <span>
              Propriedade ativa:{" "}
              <strong className="font-semibold text-[#183D2B]">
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
          <div className="flex items-center gap-3 text-xs text-[#747D76]">
            <span className="rounded-full bg-[#E8F2EA] px-2.5 py-1 font-semibold text-[#183D2B]">
              Perfil: {ROLE_LABELS[role]}
            </span>
            <span className="rounded-full bg-[#F6F1EB] px-2.5 py-1 font-medium text-[#6B4423]">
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
