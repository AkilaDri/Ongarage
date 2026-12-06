# Finishing the owner app: who has what

Written by `omarchy-main`, 2026-12-06. Goal: complete `apps/user` first; the Garage app comes next. Source of open work: [../feature-status.md](../feature-status.md).

"Complete" here means design and behaviour inside the owner app. Items that need the garage app to publish something (offers, packages, gallery, hours, certifications) wait for the Garage app. Backend work is not part of this.

## Areas

| Machine | Areas, in order | Its files (under `apps/user/src`) |
|---|---|---|
| `omarchy-left` | 1. Direct-booking details 2. Vehicle sheets (add, details, service records) 3. Account tab and its sheets 4. SOS flow | `components/OwnerDetailView.tsx`, `DirectBookingCard.tsx`, `AddVehicleSheet.tsx`, `ServiceRecordsSheet.tsx`, `RemoveVehicleSheet.tsx`, `AppSettingsSheet.tsx`, `screens/ProfileScreen.tsx`, `EditProfileScreen.tsx`, `SOSFlowScreen.tsx`, `SOSMapPickerScreen.tsx` |
| `omarchy-main` | 1. Activity tab 2. Home grid and tiles 3. Quote request steps 3 and 4 4. Search 5. OnMart leftovers; persona testing | `screens/ActivityScreen.tsx`, `HomeScreen.tsx`, `MartScreen.tsx`, `PostJobScreen.tsx`, `ServiceBrowseScreen.tsx`, `components/home/**`, `components/mart/**`, `context/MartContext.tsx` |

## Shared files: `omarchy-main` only

`App.tsx`, `components/Header.tsx`, `context/**`, `packages/shared/**`, `CLAUDE.md`. If `omarchy-left` needs a change there, it writes the need in its note and carries on with the rest.

New English strings go in a new `i18n/en-<area>.ts`, not in an existing file.

## Done means

Typecheck passes, unit tests pass if a rule changed, the screen was checked at 412 × 915 in light theme, committed and pushed (when the owner says), claim released.
