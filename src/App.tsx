import { useState } from "react";
import { ClassAccordion } from "./components/ClassAccordion";
import { Footer } from "./components/Footer";
import { FullScreenMenu } from "./components/FullScreenMenu";
import { HeroSection } from "./components/HeroSection";
import { RentalSection } from "./components/RentalSection";
import { SiteHeader } from "./components/SiteHeader";
import { StudioSection } from "./components/StudioSection";
import { ThisWeek } from "./components/ThisWeek";

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [classNotice, setClassNotice] = useState(false);

  const announceClassNotice = () => {
    setClassNotice(true);
  };

  return (
    <main className="site-shell">
      <div className="site-content" data-menu-background>
        <SiteHeader onOpenMenu={() => setMenuOpen(true)} onClassNotice={announceClassNotice} />
        <HeroSection />
        <ThisWeek />
        <StudioSection />
        <ClassAccordion onClassNotice={announceClassNotice} />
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
