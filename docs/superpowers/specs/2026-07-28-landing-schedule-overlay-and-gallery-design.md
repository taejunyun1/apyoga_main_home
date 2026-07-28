# Landing schedule overlay and photo gallery design

## Goal

Keep the existing A.P YOGA landing-page visual language while adding a focused,
full-screen weekly schedule and replacing placeholder studio imagery with the
provided photos in `public/images`.

## Scope

- `VIEW FULL SCHEDULE` opens a client-side full-screen overlay without changing
  the URL.
- The overlay reads the same public class-content data used by the landing page,
  so changes made in the admin appear in both views.
- It opens with a reduced-motion-safe vertical reveal; close controls are an
  explicit button, Escape, and the overlay backdrop.
- Desktop displays all seven weekdays as columns. Mobile uses readable
  weekday rows.
- Existing typography, ivory canvas, hairline rules, and restrained motion
  remain unchanged outside this interaction.
- Use the supplied real photos only as page imagery. No image processing or
  new visual language is introduced.

## Photo placement

| Page area | Image treatment |
| --- | --- |
| Hero | `studio-main.jpg` or another landscape studio-wide image, full-bleed in the existing hero image frame. |
| Studio | A quiet landscape studio image, cropped with `object-fit: cover`. |
| Classes | A compact 2-by-2 editorial grid of supplied studio details and spaces, while preserving the current class-copy column. |
| Rental | A warm interior image (table, kitchen, or shelf) in the existing split-section image frame. |

All images receive descriptive Korean alt text and lazy loading except the hero image.

## Components and data flow

- A `ScheduleOverlay` component receives the existing `PublicClassContent`.
- `App` owns the open/closed state and passes the open action to schedule links.
- The overlay renders items via the existing schedule formatter; no duplicate
  schedule data or API route is added.
- The shared public-content fetch remains the only client data request.

## Interaction and accessibility

- `VIEW FULL SCHEDULE` is a button where it opens the overlay.
- Opening moves keyboard focus into the dialog; closing restores focus to its
  trigger and restores page scrolling.
- The dialog uses `role="dialog"`, `aria-modal="true"`, an accessible label,
  and a visible close control.
- `prefers-reduced-motion` removes the reveal transition.

## Verification

- Unit tests cover open/close controls and schedule rendering from supplied
  content.
- Build and the existing complete test suite pass.
- Manual browser verification checks desktop and mobile layout, Escape close,
  and data parity with the inline weekly schedule.
