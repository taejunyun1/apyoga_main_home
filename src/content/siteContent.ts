export const landingSectionIds = ["schedule", "studio", "start-here", "rental"] as const;

export const brandSplash = "/images/ap-yoga-splash.png";
export const studioPlaceholder = "/images/ap-yoga-studio-placeholder.png";

export const landingImages = {
  hero: "/images/studio-main.jpg",
  studio: "/images/_IMG0270.jpg",
  classes: [
    "/images/_IMG0268.jpg",
    "/images/_IMG0276.jpg",
    "/images/_IMG0283.jpg",
    "/images/_IMG0259.jpg",
  ],
  rental: [
    { src: "/images/_IMG0183.jpg", alt: "따뜻한 테이블이 놓인 A.P YOGA 공간" },
    { src: "/images/_IMG0270.jpg", alt: "넓게 비워진 A.P YOGA 요가 공간" },
    { src: "/images/studio-main.jpg", alt: "채광이 들어오는 A.P YOGA 요가 공간" },
    { src: "/images/_IMG0255.jpg", alt: "A.P YOGA의 주방 공간" },
  ],
} as const;

type MenuItem = {
  label: string;
  href: string;
  external?: boolean;
};

export const menuItems: readonly MenuItem[] = [
  { label: "Studio", href: "#studio" },
  { label: "Schedule", href: "#schedule" },
  { label: "Classes", href: "#start-here" },
  { label: "Space Rental", href: "/reservation/rental" },
  { label: "Contact", href: "https://pf.kakao.com/_ExjfRs?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=PAcGRvZgJleHRuA2FlbQIxMQBzcnRjBmFwcF9pZA85MzY2MTk3NDMzOTI0NTkAAacSiVlwUtUKiuAfOnAq2WY08er0_PgaA_OdE5Oa9ReKAujoYEU96efdiRg4kw_aem_CQ2z_47UYfrLtie2mkDDcQ", external: true },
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
  name: "하타 Hatha",
  summary: "몸의 정렬과 호흡을 통해 균형과 안정감을 만들어가는 기본 수련입니다.",
},
{
  name: "이완 & 명상 Relaxation & Meditation",
  summary: "호흡과 명상을 중심으로 몸과 마음의 긴장을 풀고 깊은 휴식을 경험합니다.",
},
{
  name: "인 Yin",
  summary: "오래 머무르는 자세를 통해 근막을 이완하고 몸의 감각을 천천히 회복합니다.",
},
] as const;
