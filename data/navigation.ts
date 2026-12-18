export type NavKey = "home" | "tournaments" | "news" | "venues" | "board" | "entries" | "admin";

export type NavItem = {
  href: string;
  key: NavKey;
  isActive: (pathname: string) => boolean;
};

const navItems: NavItem[] = [
  { href: "/", key: "home", isActive: (pathname) => pathname === "/" },
  {
    href: "/tournaments",
    key: "tournaments",
    isActive: (pathname) => pathname.startsWith("/tournaments"),
  },
  { href: "/entries", key: "entries", isActive: (pathname) => pathname.startsWith("/entries") },
  { href: "/news", key: "news", isActive: (pathname) => pathname.startsWith("/news") },
  { href: "/venues", key: "venues", isActive: (pathname) => pathname.startsWith("/venues") },
  { href: "/board", key: "board", isActive: (pathname) => pathname.startsWith("/board") },
  { href: "/admin", key: "admin", isActive: (pathname) => pathname.startsWith("/admin") },
];

/** 상단 메뉴는 방문자용만 둡니다. 관리자는 주소 /admin 로 들어갑니다. */
export const publicNavItems = navItems.filter((item) => item.key !== "admin");
