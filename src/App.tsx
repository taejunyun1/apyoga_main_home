import { useEffect, useRef, useState } from "react";
import { Footer } from "./components/Footer";
import { FullScreenMenu } from "./components/FullScreenMenu";
import { HeroSection } from "./components/HeroSection";
import { RentalSection } from "./components/RentalSection";
import { ScrollScheduleOverlay } from "./components/ScrollScheduleOverlay";
import { ScheduleOverlay } from "./components/ScheduleOverlay";
import { SiteHeader } from "./components/SiteHeader";
import { StartHereSection } from "./components/StartHereSection";
import { StudioSection } from "./components/StudioSection";
import { RentalPage } from "./features/public/RentalPage";
import { AdminLoginPage } from "./features/admin/AdminLoginPage";
import { AdminRentalDashboard } from "./features/admin/AdminRentalDashboard";
import { usePublicClassContent } from "./features/classes/public-class-content";
import { useReservationSettings } from "./features/public/reservation-settings";

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const scheduleTriggerRef = useRef<HTMLButtonElement>(null);
  const startHereScheduleTriggerRef = useRef<HTMLButtonElement>(null);
  const scheduleReturnFocusRef = useRef<HTMLButtonElement | null>(null);
  const isAdminPath = window.location.pathname === "/admin";
  const isPublicLanding = !isAdminPath && window.location.pathname !== "/reservation/rental";
  const classContent = usePublicClassContent(isPublicLanding);
  const reservationUrl = useReservationSettings(isPublicLanding);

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

  if (window.location.pathname === "/reservation/rental") return <RentalPage />;

  function openSchedule(triggerRef?: React.RefObject<HTMLButtonElement | null>) {
    scheduleReturnFocusRef.current = triggerRef?.current ?? null;
    setScheduleOpen(true);
  }

  function closeSchedule() {
    setScheduleOpen(false);
    requestAnimationFrame(() => scheduleReturnFocusRef.current?.focus());
  }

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
        <SiteHeader onOpenMenu={() => setMenuOpen(true)} reservationUrl={reservationUrl} />
        <div className="hero-schedule-shell">
          <HeroSection />
          <ScrollScheduleOverlay
            content={classContent}
            onOpenFullSchedule={() => openSchedule(scheduleTriggerRef)}
            triggerRef={scheduleTriggerRef}
          />
        </div>
        <StudioSection />
        <StartHereSection
          content={classContent}
          reservationUrl={reservationUrl}
          onOpenSchedule={() => openSchedule(startHereScheduleTriggerRef)}
          scheduleTriggerRef={startHereScheduleTriggerRef}
        />
        <RentalSection />
        <Footer />
      </div>
      <ScheduleOverlay open={scheduleOpen} content={classContent} onClose={closeSchedule} />
      <FullScreenMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </main>
  );
}

export default App;
