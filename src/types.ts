export type SpaceBookingStatus = "pending" | "approved" | "rejected" | "cancelled" | "completed";

export interface SpaceTimeSlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  displayOrder: number;
}

export type SpaceAvailabilityReason = "booked" | "blocked" | "inactive";

export interface SpaceAvailabilitySlot extends SpaceTimeSlot {
  available: boolean;
  reason?: SpaceAvailabilityReason;
}

export interface SpaceBookingInput {
  name: string;
  phone: string;
  email: string;
  bookingDate: string;
  timeSlotId: string;
  guestCount: number;
  purpose: string;
  requestMessage: string;
  privacyConsent: true;
  termsConsent: true;
  website: "";
  status: "pending";
}

export interface ClassScheduleItem {
  id: string;
  startTime: string | null;
  title: string;
  displayOrder: number;
}

export interface ClassDefinition {
  id: string;
  name: string;
  summary: string;
  displayOrder: number;
}

export type RentalGuide = Partial<Record<"capacity" | "availableHours" | "equipment" | "locationNote" | "policyNote" | "pricing", string>>;

export type AdminRentalGuide = {
  capacity: string;
  capacityPublic: boolean;
  availableHours: string;
  availableHoursPublic: boolean;
  equipment: string;
  equipmentPublic: boolean;
  locationNote: string;
  locationNotePublic: boolean;
  policyNote: string;
  policyNotePublic: boolean;
  pricing: string;
  pricingPublic: boolean;
};
