"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Sliders,
} from "lucide-react";
import { HatsuneLogo } from "@/components/ui/HatsuneLogo";
import { hatsuneApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/communication", label: "Live Communication", icon: MessageSquare },
  { href: "/signal-lab", label: "Signal Lab", icon: Activity },
  { href: "/training", label: "Model Training", icon: Cpu },
  { href: "/calibration", label: "Calibration", icon: Sliders },
  { href: "/vocabulary", label: "Vocabulary", icon: BookOpen },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function TopNav() {
  const pathname = usePathname();
  const { data: health, isError, isLoading } = useQuery({
    queryKey: ["backend-health"],
    queryFn: hatsuneApi.getHealth,
    refetchInterval: 15_000,
  });

  const isHealthy = health?.status === "healthy" && health?.database_connected;

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#0B0E14] bg-[#F5F3EE]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0 focus:outline-none">
          <HatsuneLogo />
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 overflow-x-auto lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors border",
                  active
                    ? "border-[#0B0E14] bg-[#00D5F2] text-[#0B0E14] font-bold shadow-[2px_2px_0px_#0B0E14]"
                    : "border-transparent text-[#475569] hover:border-[#0B0E14] hover:bg-[#FAF9F6] hover:text-[#0B0E14]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            title={
              isError
                ? "Backend unreachable"
                : health
                  ? `Backend ${health.status} (v${health.version}) | DB: ${health.database_connected ? "Connected" : "Offline"}`
                  : "Checking backend..."
            }
            className={cn(
              "inline-flex items-center gap-2 border-[1.5px] border-[#0B0E14] px-3 py-1 text-xs font-mono shadow-[2px_2px_0px_#0B0E14]",
              isLoading
                ? "bg-[#FAF9F6] text-[#475569]"
                : isError || !isHealthy
                  ? "bg-[#FFF3EB] text-[#D96B27]"
                  : "bg-[#0B0E14] text-[#00D5F2]"
            )}
          >
            <span
              className={cn(
                "h-2 w-2",
                isLoading
                  ? "bg-[#475569]"
                  : isError || !isHealthy
                    ? "bg-[#D96B27]"
                    : "bg-[#00D5F2]"
              )}
            />
            <span className="hidden sm:inline">
              {isLoading
                ? "CONNECTING"
                : isError
                  ? "API OFFLINE"
                  : isHealthy
                    ? "API READY"
                    : "DEGRADED"}
            </span>
          </div>
        </div>
      </div>

      {/* Compact mobile/tablet nav */}
      <nav
        aria-label="Mobile Navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#0B0E14]/20 px-4 py-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-mono uppercase transition-colors",
                active
                  ? "border border-[#0B0E14] bg-[#00D5F2] text-[#0B0E14] font-bold"
                  : "text-[#475569] hover:text-[#0B0E14]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
