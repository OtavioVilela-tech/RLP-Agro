"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Settings,
  Sprout,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { NAV_ITEMS, type NavItem } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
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

/**
 * Estrutura das telas logadas: barra no topo com a fazenda e as abas
 * (computador) e barra de navegação embaixo (celular). Só entram no menu
 * os módulos que já funcionam.
 */
export function AppShell({
  children,
  profile,
  activeFarm,
  role,
  permissions,
  farms,
}: AppShellProps) {
  const pathname = usePathname();

  const navItems = NAV_ITEMS.filter((item) => {
    if (item.comingSoon) return false;
    if (!item.requiredPermission) return true;
    return hasPermission(role, permissions, item.requiredPermission);
  });
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <FarmSwitcher activeFarm={activeFarm} farms={farms} />

          <nav aria-label="Principal" className="hidden flex-1 items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center rounded-control px-4 text-body font-semibold transition-colors",
                  isActive(item.href)
                    ? "bg-nav text-white"
                    : "text-ink-muted hover:bg-surface-sunken hover:text-ink"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-48 truncate text-body text-ink-muted xl:inline">
              {profile.full_name || profile.email}
            </span>
            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Sair da conta"
                className="inline-flex h-touch items-center gap-2 rounded-control px-3 text-body font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink cursor-pointer"
              >
                <LogOut className="size-5" aria-hidden />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
        {children}
      </main>

      {/* Celular: até 4 destinos, sempre à mão do polegar. */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}>
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 text-caption font-semibold",
                    active ? "text-brand-strong" : "text-ink-muted"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-14 items-center justify-center rounded-control",
                      active && "bg-brand-soft"
                    )}
                  >
                    <Icon className="size-6" aria-hidden />
                  </span>
                  {item.shortLabel ?? item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function FarmSwitcher({
  activeFarm,
  farms,
}: {
  activeFarm: Farm;
  farms: FarmMembershipSummary[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function choose(farmId: string) {
    if (farmId === activeFarm.id) {
      setOpen(false);
      return;
    }
    setSwitching(true);
    try {
      await switchActiveFarmAction(farmId);
      setOpen(false);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={switching}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-touch min-w-0 max-w-[60vw] items-center gap-2 rounded-control px-2 text-left hover:bg-surface-sunken cursor-pointer lg:max-w-72"
      >
        <span className="truncate text-title font-bold text-ink">{activeFarm.name}</span>
        <ChevronDown className="size-5 shrink-0 text-ink-muted" aria-hidden />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="menu"
            className="absolute left-0 top-full z-50 mt-2 w-72 rounded-card border border-line bg-surface p-2 shadow-float"
          >
            {farms.map((item) => {
              const current = item.farm.id === activeFarm.id;
              return (
                <button
                  key={item.farm.id}
                  type="button"
                  role="menuitem"
                  onClick={() => choose(item.farm.id)}
                  className="flex min-h-touch w-full items-center justify-between gap-3 rounded-control px-3 text-left text-body hover:bg-surface-sunken cursor-pointer"
                >
                  <span className={cn("truncate", current && "font-semibold")}>
                    {item.farm.name}
                  </span>
                  {current && <Check className="size-5 shrink-0 text-brand" aria-label="Fazenda atual" />}
                </button>
              );
            })}
            <Link
              href="/onboarding?new=1"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="mt-1 flex min-h-touch items-center gap-2 rounded-control border-t border-line px-3 pt-1 text-body font-semibold text-brand-strong hover:bg-surface-sunken"
            >
              <Plus className="size-5" aria-hidden />
              Nova propriedade
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
