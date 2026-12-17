export type NavItem = {
  href: string;
  label: string;
  icon: string;
  exact?: boolean;
  /** Extra path prefixes that should mark this item active without adding sidebar children. */
  alsoActive?: string[];
  children?: NavItem[];
};

export const OWNER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", exact: true },
  {
    href: "/owner/business-units",
    label: "Business Units",
    icon: "grid",
    // Children are filled at runtime from Supabase business_units via buildOwnerNav().
    children: [],
  },
  { href: "/owner/finance", label: "Finance", icon: "file" },
  { href: "/owner/reports", label: "Reports", icon: "chart" },
  { href: "/owner/users", label: "Users & Permissions", icon: "user" },
  { href: "/owner/audit-logs", label: "Audit Logs", icon: "clipboard-list" },
  { href: "/owner/settings", label: "System Settings", icon: "settings" },
];

const DEFAULT_UNIT_NAV: NavItem[] = [
  { href: "/rice", label: "Rice Mill & Warehouse", icon: "wheat" },
  { href: "/farm", label: "Farm & Tractor Services", icon: "tractor" },
  { href: "/supermarket", label: "Supermarket", icon: "cart" },
  { href: "/property", label: "Properties & Rentals", icon: "building" },
  { href: "/livestock", label: "Livestock Farm", icon: "paw" },
  { href: "/school", label: "School Management", icon: "school" },
  { href: "/beekeeping", label: "Beekeeping", icon: "hexagon" },
];

/** Build Owner sidebar nav with Business Units children from the shared BU source. */
export function buildOwnerNav(
  units?: { code: string; name: string; slug?: string }[],
): NavItem[] {
  const children =
    units && units.length > 0
      ? units.map((unit) => ({
          href: `/${unit.slug || unit.code}`,
          label: unit.name,
          icon:
            DEFAULT_UNIT_NAV.find((item) => item.href === `/${unit.code}`)?.icon ?? "building",
        }))
      : DEFAULT_UNIT_NAV;

  return OWNER_NAV.map((item) =>
    item.href === "/owner/business-units" ? { ...item, children } : item,
  );
}

export const SCHOOL_NAV: NavItem[] = [
  { href: "/school", label: "Overview", icon: "dashboard", exact: true },
  { href: "/school/students", label: "Students", icon: "user" },
  { href: "/school/promotions", label: "Promotions", icon: "school" },
  { href: "/school/admissions", label: "Admissions", icon: "user-plus" },
  { href: "/school/parents", label: "Parents / Guardians", icon: "users-round" },
  { href: "/school/classes", label: "Classes", icon: "book" },
  { href: "/school/staff", label: "Staff", icon: "users", alsoActive: ["/school/teachers"] },
  { href: "/school/subjects", label: "Subjects", icon: "book" },
  { href: "/school/exams-results", label: "Exams & Results", icon: "reports", alsoActive: ["/school/exams"] },
  {
    href: "/school/fees",
    label: "Finance",
    icon: "finance",
    alsoActive: ["/school/expenses", "/school/development-fund"],
    children: [
      { href: "/school/fees", label: "Fees & Payments", icon: "money" },
      { href: "/school/development-fund", label: "Development Fund", icon: "money" },
      { href: "/school/expenses", label: "Expenses", icon: "wallet" },
      { href: "/school/expenses/salaries", label: "Salaries", icon: "wallet" },
    ],
  },
  { href: "/school/store", label: "Store & Inventory", icon: "package" },
  {
    href: "/school/transport",
    label: "Transport",
    icon: "bus",
    children: [
      { href: "/school/transport/buses", label: "School Buses", icon: "bus" },
      { href: "/school/transport/drivers", label: "Drivers", icon: "user" },
      { href: "/school/transport/routes", label: "Routes", icon: "route" },
      { href: "/school/transport/service", label: "Service", icon: "wrench", alsoActive: ["/school/transport/fuel", "/school/transport/maintenance"] },
    ],
  },
  { href: "/school/reports", label: "Reports", icon: "reports" },
  { href: "/school/settings", label: "Settings", icon: "settings" },
];

export const RICE_NAV: NavItem[] = [
  { href: "/rice", label: "Overview", icon: "dashboard", exact: true },
  { href: "/rice/purchases", label: "Purchases", icon: "wallet", alsoActive: ["/rice/farmers"] },
  { href: "/rice/loans", label: "Farmer Loans", icon: "money", alsoActive: ["/rice/loans"] },
  { href: "/rice/milling", label: "Milling & Production", icon: "wheat", alsoActive: ["/rice/grading"] },
  { href: "/rice/warehouse", label: "Warehouse", icon: "warehouse", alsoActive: ["/rice/stock"] },
  { href: "/rice/customer-storage", label: "Customer Storage", icon: "package" },
  { href: "/rice/sales", label: "Sales & Dispatch", icon: "money", alsoActive: ["/rice/payments"] },
  { href: "/rice/finance", label: "Finance", icon: "finance" },
  { href: "/rice/reports", label: "Reports", icon: "reports" },
  { href: "/rice/settings", label: "Settings", icon: "settings" },
];

export const FARM_NAV: NavItem[] = [
  { href: "/farm", label: "Overview", icon: "dashboard", exact: true },
  { href: "/farm/tractors", label: "Tractors & Equipment", icon: "tractor" },
  { href: "/farm/jobs", label: "Farm Services", icon: "wrench" },
  { href: "/farm/operations", label: "Company Farm", icon: "wheat" },
  { href: "/farm/fuel", label: "Fuel & Maintenance", icon: "fuel" },
  { href: "/farm/finance", label: "Finance", icon: "finance" },
  { href: "/farm/reports", label: "Reports", icon: "reports" },
  { href: "/farm/customers", label: "Customers", icon: "user" },
  { href: "/farm/suppliers", label: "Suppliers", icon: "users-round" },
  { href: "/farm/staff", label: "Employees", icon: "users" },
  { href: "/farm/settings", label: "Settings", icon: "settings" },
];

export const SUPERMARKET_NAV: NavItem[] = [
  {
    href: "/supermarket",
    label: "Overview",
    icon: "dashboard",
    exact: true,
  },
  {
    href: "/supermarket/sales",
    label: "Sales",
    icon: "cart",
    exact: true,
    children: [
      { href: "/supermarket/pos", label: "POS / New Sale", icon: "cart" },
      { href: "/supermarket/sales", label: "Sales", icon: "cart", exact: true },
      { href: "/supermarket/returns", label: "Returns", icon: "clipboard" },
    ],
  },
  {
    href: "/supermarket/products",
    label: "Inventory",
    icon: "package",
    exact: true,
    children: [
      { href: "/supermarket/products", label: "Products", icon: "package" },
      { href: "/supermarket/stock", label: "Stock", icon: "warehouse", exact: true },
    ],
  },
  {
    href: "/supermarket/promotions",
    label: "Promotions",
    icon: "money",
  },
  {
    href: "/supermarket/purchasing",
    label: "Purchasing",
    icon: "wallet",
  },
  {
    href: "/supermarket/finance",
    label: "Finance",
    icon: "finance",
    exact: true,
    children: [
      { href: "/supermarket/finance", label: "Overview", icon: "finance", exact: true },
      { href: "/supermarket/finance/expenses", label: "Expenses", icon: "wallet" },
      { href: "/supermarket/finance/salaries", label: "Salaries", icon: "wallet" },
      { href: "/supermarket/finance/payments", label: "Payments", icon: "money" },
      { href: "/supermarket/finance/petty-cash", label: "Petty Cash", icon: "wallet" },
      { href: "/supermarket/finance/tax-vat", label: "Tax & VAT", icon: "audit" },
      { href: "/supermarket/finance/banking", label: "Banking", icon: "finance" },
    ],
  },
  {
    href: "/supermarket/reconciliation",
    label: "Reconciliation",
    icon: "audit",
    alsoActive: [
      "/supermarket/sales/reconciliation",
      "/supermarket/finance/cash-reconciliation",
      "/supermarket/stock/reconciliation",
      "/supermarket/finance/bank-reconciliation",
    ],
  },
  {
    href: "/supermarket/reports",
    label: "Reports",
    icon: "reports",
  },
  { href: "/supermarket/settings", label: "Settings", icon: "settings" },
];

export const PROPERTY_NAV: NavItem[] = [
  { href: "/property", label: "Property Dashboard", icon: "dashboard", exact: true },
  { href: "/property/properties", label: "Properties", icon: "building" },
  { href: "/property/units", label: "Units", icon: "building" },
  { href: "/property/tenants", label: "Tenants", icon: "users" },
  { href: "/property/contracts", label: "Contracts", icon: "audit" },
  { href: "/property/invoices", label: "Rent Invoices", icon: "money" },
  { href: "/property/hall-bookings", label: "Hall Bookings", icon: "clipboard" },
  { href: "/property/expenses", label: "Expenses", icon: "wallet" },
  { href: "/property/reports", label: "Reports", icon: "reports" },
];

export const LIVESTOCK_NAV: NavItem[] = [
  { href: "/livestock", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/livestock/animals", label: "Livestock Management", icon: "paw" },
  { href: "/livestock/houses", label: "Poultry Houses", icon: "home" },
  { href: "/livestock/expenses", label: "Expenses", icon: "wallet" },
  { href: "/livestock/reports", label: "Reports", icon: "reports" },
];

export const BEEKEEPING_NAV: NavItem[] = [
  { href: "/beekeeping", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/beekeeping/hives", label: "Beehives", icon: "hexagon" },
  { href: "/beekeeping/harvests", label: "Harvest Records", icon: "flower" },
  { href: "/beekeeping/sales", label: "Sales & Expenses", icon: "money" },
  { href: "/beekeeping/reports", label: "Reports", icon: "reports" },
];

export function collectNavPaths(items: NavItem[], into: Set<string> = new Set()) {
  for (const item of items) {
    const path = item.href.split("?")[0];
    if (path.startsWith("/")) into.add(path);
    for (const extra of item.alsoActive ?? []) {
      const extraPath = extra.split("?")[0];
      if (extraPath.startsWith("/")) into.add(extraPath);
    }
    if (item.children?.length) collectNavPaths(item.children, into);
  }
  return into;
}

export const MODULE_NAV: Record<string, NavItem[]> = {
  owner: buildOwnerNav(),
  school: SCHOOL_NAV,
  rice: RICE_NAV,
  farm: FARM_NAV,
  supermarket: SUPERMARKET_NAV,
  property: PROPERTY_NAV,
  livestock: LIVESTOCK_NAV,
  beekeeping: BEEKEEPING_NAV,
};

/** Unfiltered catalog. Use `searchIndexForUser` in the UI. */
export const SEARCH_INDEX = [
  ...buildOwnerNav().flatMap((item) => [
    { label: item.label, href: item.href, group: "Platform" },
    ...(item.children ?? []).map((child) => ({
      label: child.label,
      href: child.href,
      group: "Business Units",
    })),
  ]),
  ...Object.entries(MODULE_NAV)
    .filter(([code]) => code !== "owner")
    .flatMap(([code, items]) =>
      items.flatMap((item) => [
        { label: item.label, href: item.href, group: code },
        ...(item.children ?? []).map((child) => ({
          label: child.label,
          href: child.href,
          group: code,
        })),
      ]),
    ),
];

export function findNavLabel(pathname: string, items: NavItem[]): string | null {
  for (const item of items) {
    if (item.children) {
      const nested = findNavLabel(pathname, item.children);
      if (nested) return nested;
    }
    if (item.exact ? pathname === item.href : pathname === item.href) {
      return item.label;
    }
    if (!item.exact && pathname.startsWith(`${item.href}/`)) {
      return item.label;
    }
  }
  return null;
}
