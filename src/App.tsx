import { useEffect, useState } from "react";
import { ClassAccordion } from "./components/ClassAccordion";
import { Footer } from "./components/Footer";
import { FullScreenMenu } from "./components/FullScreenMenu";
import { HeroSection } from "./components/HeroSection";
import { RentalSection } from "./components/RentalSection";
import { ScrollScheduleOverlay } from "./components/ScrollScheduleOverlay";
import { SiteHeader } from "./components/SiteHeader";
import { StudioSection } from "./components/StudioSection";
import { RentalPage } from "./features/public/RentalPage";
import { AdminLoginPage } from "./features/admin/AdminLoginPage";
import { AdminRentalDashboard } from "./features/admin/AdminRentalDashboard";
import { usePublicClassContent } from "./features/classes/public-class-content";

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [classNotice, setClassNotice] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const isAdminPath = window.location.pathname === "/admin";
  const isPublicLanding = !isAdminPath && window.location.pathname !== "/reservation/rental";
  const classContent = usePublicClassContent(isPublicLanding);

  useEffect(() => {
    if (!isAdminPath || adminChecked) return;
    let active = true;
    fetch("/api/admin/session", { credentials: "same-origin" })
      .then((response) => response.ok ? response.json() as Promise<{ authenticated?: boolean }> : { authenticated: false })
      .then((data) => { if (active) setAdminAuthenticated(data.authenticated === true); })
      .catch(() => { if (active) setAdminAuthenticated(false); })
      .finally(() => { if (active) setAdminChecked(true); });
    return () => { active = false; };
  }, [adminChecked, isAdminPath]);

  const announceClassNotice = () => {
    setClassNotice(true);
  };

  if (window.location.pathname === "/reservation/rental") return <RentalPage />;

  if (isAdminPath) {
    if (!adminChecked) {
      return <main className="admin-login"><p className="admin-loading">관리자 세션을 확인하고 있습니다.</p></main>;
    }
    return adminAuthenticated
      ? <AdminRentalDashboard onLogout={() => setAdminAuthenticated(false)} />
      : <AdminLoginPage onAuthenticated={() => setAdminAuthenticated(true)} />;
  }

  return (
    <main className="site-shell">
      <div className="site-content" data-menu-background>
        <SiteHeader onOpenMenu={() => setMenuOpen(true)} onClassNotice={announceClassNotice} />
        <div className="hero-schedule-shell">
          <HeroSection />
          <ScrollScheduleOverlay content={classContent} />
        </div>
        <StudioSection />
        <ClassAccordion content={classContent} onClassNotice={announceClassNotice} />
        <RentalSection />
        <Footer />
      </div>
      <FullScreenMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <p className="sr-only" role="status" aria-live="polite">
        {classNotice ? "수업 예약 준비 중" : ""}
      </p>
      {classNotice && (
        <div className="class-notice" role="status">
          <p>수업 예약 준비 중</p>
          <button type="button" onClick={() => setClassNotice(false)} aria-label="안내 닫기">×</button>
        </div>
      )}
    </main>
  );
}

export default App;
