import type { ReactNode } from "react";

export type AdminView = "overview" | "bookings" | "rental-calendar" | "classes" | "settings";

export const adminViews: Array<{ id: AdminView; label: string; description: string }> = [
  { id: "overview", label: "홈", description: "운영 요약과 방문 행동" },
  { id: "bookings", label: "대관 신청", description: "신청 확인과 승인" },
  { id: "rental-calendar", label: "대관 일정", description: "캘린더와 시간대" },
  { id: "classes", label: "수업 관리", description: "시간표와 수업 소개" },
  { id: "settings", label: "설정·기록", description: "예약 연결과 변경 이력" },
];

const adminViewIds = new Set<AdminView>(adminViews.map((item) => item.id));

export function adminViewFromHash(hash: string): AdminView {
  const value = hash.replace(/^#/, "") as AdminView;
  return adminViewIds.has(value) ? value : "overview";
}

export function adminViewHash(view: AdminView): string {
  return `#${view}`;
}

export function AdminNavigation({
  activeView,
  onChange,
}: {
  activeView: AdminView;
  onChange: (view: AdminView) => void;
}) {
  return (
    <nav className="admin-navigation" aria-label="관리자 메뉴">
      {adminViews.map((item) => (
        <a
          key={item.id}
          href={adminViewHash(item.id)}
          aria-current={activeView === item.id ? "page" : undefined}
          onClick={(event) => {
            event.preventDefault();
            onChange(item.id);
          }}
        >
          <strong>{item.label}</strong>
          <span>{item.description}</span>
        </a>
      ))}
    </nav>
  );
}

export function AdminPanel({
  view,
  activeView,
  children,
}: {
  view: AdminView;
  activeView: AdminView;
  children: ReactNode;
}) {
  return (
    <section
      className="admin-panel"
      data-admin-view={view}
      hidden={view !== activeView}
    >
      {children}
    </section>
  );
}
