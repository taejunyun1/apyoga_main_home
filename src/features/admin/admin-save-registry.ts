export const adminSaveSectionOrder = ["reservationSettings", "rentalGuide", "timeSlots", "classSchedule", "classDefinitions"] as const;

export type AdminSaveSection = typeof adminSaveSectionOrder[number];

export type AdminSaveRegistration = {
  dirty: boolean;
  save: () => Promise<void>;
};

export async function saveDirtyAdminSections(
  registrations: Partial<Record<AdminSaveSection, AdminSaveRegistration>>,
): Promise<AdminSaveSection[]> {
  const saved: AdminSaveSection[] = [];
  for (const section of adminSaveSectionOrder) {
    const registration = registrations[section];
    if (!registration?.dirty) continue;
    await registration.save();
    saved.push(section);
  }
  return saved;
}
