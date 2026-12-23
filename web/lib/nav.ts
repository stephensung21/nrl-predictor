// The menu: five tabs on every screen (components/app-nav.tsx). Tips, Ladder and Footy each hold a few
// pages, named in a row above the page's title (components/section-tabs.tsx). What's left is in More.

export type NavLink = { href: string; label: string; adminOnly?: boolean };

export const SECTIONS = {
  tips: [
    { href: "/tipping", label: "Match tips" },
    { href: "/last-man-standing", label: "Last man standing" },
    { href: "/dally-m", label: "Dally M" },
  ],
  ladder: [
    { href: "/tipping/ladder", label: "Ladder" },
    { href: "/groups", label: "Groups" },
  ],
  footy: [
    { href: "/teams", label: "Teams" },
    { href: "/players", label: "Players" },
    { href: "/news", label: "News" },
  ],
} satisfies Record<string, NavLink[]>;

/** More's two groups: the Model, and you. */
export const MORE_GROUPS: NavLink[][] = [
  [
    { href: "/odds", label: "Model vs market" },
    { href: "/model", label: "The Model" },
    { href: "/about", label: "How the Model works" },
  ],
  [
    { href: "/account", label: "Your account" },
    { href: "/tipping/admin", label: "Admin", adminOnly: true },
  ],
];

export type TabName = "home" | keyof typeof SECTIONS | "more";

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** The tab a page belongs to. Null for pages outside the menu, such as signing in. */
export function tabFor(path: string): TabName | null {
  if (path === "/" || under(path, "/round") || under(path, "/match")) return "home";
  // The longest address wins: /tipping/ladder and /tipping/admin aren't Match tips.
  const links: [TabName, NavLink][] = [
    ...Object.entries(SECTIONS).flatMap(([tab, items]) => items.map((l): [TabName, NavLink] => [tab as TabName, l])),
    ...MORE_GROUPS.flat().map((l): [TabName, NavLink] => ["more", l]),
  ];
  const found = links.filter(([, l]) => under(path, l.href)).sort(([, a], [, b]) => b.href.length - a.href.length)[0];
  return found?.[0] ?? null;
}

/** The pages to name above this page's title: its section's, when it is one of them. A page further in, such as
 *  a group's invite, has none. */
export function sectionFor(path: string): NavLink[] | null {
  return Object.values(SECTIONS).find((items) => items.some((l) => l.href === path)) ?? null;
}
