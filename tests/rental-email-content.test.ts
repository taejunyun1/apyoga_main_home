import { expect, it } from "vitest";
import { adminRentalRequestEmail, applicantRentalEmail } from "../src/worker/rental-email-content";

const booking = {
  name: "홍길동", phone: "010-0000-0000", email: "guest@example.com", bookingDate: "2026-08-10",
  startTime: "10:00", endTime: "12:00", guestCount: 5, purpose: "워크숍", requestMessage: "프로젝터가 필요합니다.",
};

it("includes the applicant reservation details and Kakao contact link", () => {
  const email = applicantRentalEmail("booking_received", booking);
  expect(email.subject).toContain("접수");
  expect(email.text).toContain("2026-08-10 · 10:00–12:00");
  expect(email.text).toContain("예상 인원: 5명");
  expect(email.text).toContain("https://pf.kakao.com/_ExjfRs");
});

it("includes operational details in the admin request email", () => {
  const email = adminRentalRequestEmail(booking);
  expect(email.text).toContain("연락처: 010-0000-0000");
  expect(email.text).toContain("요청 사항: 프로젝터가 필요합니다.");
});

it("adds a rejection reason only when supplied", () => {
  expect(applicantRentalEmail("booking_rejected", booking, "운영상 이용이 어렵습니다.").text).toContain("안내 사유: 운영상 이용이 어렵습니다.");
  expect(applicantRentalEmail("booking_rejected", booking).text).not.toContain("안내 사유:");
});
