export const landingSectionIds = ["schedule", "studio", "classes", "rental"] as const;

export const brandSplash = "/images/ap-yoga-splash.png";
export const studioPlaceholder = "/images/ap-yoga-studio-placeholder.png";

type MenuItem = {
  label: string;
  href: string;
  external?: boolean;
};

export const menuItems: readonly MenuItem[] = [
  { label: "Studio", href: "#studio" },
  { label: "Schedule", href: "#schedule" },
  { label: "Classes", href: "#classes" },
  { label: "Space Rental", href: "/reservation/rental" },
  { label: "Contact", href: "mailto:apyoga.app@gmail.com" },
  { label: "Instagram", href: "https://www.instagram.com/apyoga.studio/", external: true },
];

export const weeklySchedule = [
  { day: "MON", detail: "Studio notes\nand quiet practice" },
  { day: "TUE", detail: "06:10 Morning practice\n13:30 Focused practice" },
  { day: "WED", detail: "Studio notes\nand quiet practice" },
  { day: "THU", detail: "06:10 Morning practice\n13:30 Focused practice" },
  { day: "FRI", detail: "Studio notes\nand quiet practice" },
  { day: "SAT", detail: "Weekly updates\non Instagram" },
  { day: "SUN", detail: "Weekly updates\non Instagram" },
] as const;

export const classDetails = [
  {
    name: "Hatha",
    summary: "A steady, considered practice for finding alignment and ease.",
  },
  {
    name: "Vinyasa",
    summary: "Breath-led movement that builds warmth, presence, and flow.",
  },
  {
    name: "Yin",
    summary: "A slower practice with time to settle into stillness and release.",
  },
] as const;
