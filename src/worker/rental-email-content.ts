export type RentalEmailBooking = {
  name: string;
  phone: string;
  email: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  purpose: string;
  requestMessage: string;
};

type ApplicantEvent = "booking_received" | "booking_approved" | "booking_rejected" | "booking_cancelled";
const kakaoUrl = "https://pf.kakao.com/_ExjfRs?utm_source=ig&utm_medium=social&utm_content=link_in_bio";

const eventCopy: Record<ApplicantEvent, { subject: string; intro: string }> = {
  booking_received: { subject: "A.P YOGA 공간 대관 신청이 접수되었습니다", intro: "신청 내용을 확인한 뒤 안내드리겠습니다." },
  booking_approved: { subject: "A.P YOGA 공간 대관 신청이 승인되었습니다", intro: "아래 일정으로 대관이 승인되었습니다." },
  booking_rejected: { subject: "A.P YOGA 공간 대관 신청 안내", intro: "대관 신청과 관련해 안내드립니다." },
  booking_cancelled: { subject: "A.P YOGA 공간 대관 신청이 취소되었습니다", intro: "아래 대관 신청이 취소되었습니다." },
};

function bookingLines(booking: RentalEmailBooking): string[] {
  return [
    `신청자: ${booking.name}`,
    `이용 일정: ${booking.bookingDate} · ${booking.startTime}–${booking.endTime}`,
    `예상 인원: ${booking.guestCount}명`,
    `대관 목적: ${booking.purpose || "미입력"}`,
  ];
}

export function applicantRentalEmail(event: ApplicantEvent, booking: RentalEmailBooking, rejectionReason?: string): { subject: string; text: string } {
  const copy = eventCopy[event];
  const reason = event === "booking_rejected" && rejectionReason?.trim() ? [`안내 사유: ${rejectionReason.trim()}`] : [];
  return {
    subject: copy.subject,
    text: [
      `${booking.name}님, 안녕하세요. A.P YOGA입니다.`,
      "",
      copy.intro,
      "",
      ...bookingLines(booking),
      ...reason,
      "",
      "문의가 필요하시면 아래 카카오 채널로 연락해 주세요.",
      kakaoUrl,
    ].join("\n"),
  };
}

export function adminRentalRequestEmail(booking: RentalEmailBooking): { subject: string; text: string } {
  return {
    subject: `새 공간 대관 신청 · ${booking.bookingDate} ${booking.startTime}`,
    text: [
      "새 공간 대관 신청이 접수되었습니다.",
      "",
      ...bookingLines(booking),
      `연락처: ${booking.phone}`,
      `이메일: ${booking.email}`,
      `요청 사항: ${booking.requestMessage || "없음"}`,
      "",
      "관리자 페이지에서 신청 내용을 확인해 주세요.",
    ].join("\n"),
  };
}
