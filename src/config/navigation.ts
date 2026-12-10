export type PrimaryRoute = "/catalog" | "/hunting-list";

export interface PrimaryNavItem {
  href: PrimaryRoute;
  labelKey: "catalog" | "huntingList";
}

export const PRIMARY_NAV_ITEMS: readonly PrimaryNavItem[] = [
  { href: "/catalog", labelKey: "catalog" },
  { href: "/hunting-list", labelKey: "huntingList" },
] as const;

export function isRouteActive(pathname: string, href: PrimaryRoute): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
