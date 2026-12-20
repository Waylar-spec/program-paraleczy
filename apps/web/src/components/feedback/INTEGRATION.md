# Informacja zwrotna po sesji — integracja

Tabele: `supabase_session_feedback.sql` (repo root, idempotentny, już zastosowany).
Akcje: `src/lib/actions/feedback.ts`. Typy/etykiety: `src/lib/feedback.ts`.

## Pacjent (A1 / A2)

**Koniec treningu — `WorkoutPlayer.tsx` (A2).** Po `VasPainModal` (gdy `onSubmit` się wykona) pokaż:

```tsx
{showFeedback && (
  <SessionFeedbackForm
    kod={kod}
    programId={programId}
    onDone={() => setShowFeedback(false)}
    onSkip={() => setShowFeedback(false)}
  />
)}
```

Domyślnie to nakładka (`variant="sheet"`, `z-index` 70 — nad odtwarzaczem `z-[60]`).
`variant="inline"` daje samą kartę. Jeśli pacjent ocenił już dziś ten program, podaj
`initial={await getTodaySessionFeedback(kod, programId)}` albo w ogóle nie pokazuj formularza.
Ponowne wysłanie tego samego dnia nadpisuje ocenę (jedna na program i dzień).

**Ekran ćwiczenia — odtwarzacz (A2) albo lista ćwiczeń `PatientProgramView.tsx` (A1):**

```tsx
<ExerciseFlagButton kod={kod} programItemId={item.id} exerciseName={ex.name}
  initialFlags={todayFlags.filter((f) => f.programItemId === item.id).map((f) => f.flag)} />
```

`todayFlags` = `getTodayExerciseFlags(kod, programId)` (raz na stronę, w komponencie serwerowym).
`appearance="pill"` daje przycisk z napisem „Zgłoś”. Obie wersje są ciemne (Fizjofy).

## Klinicysta

- Profil pacjenta: `<PatientFeedbackSection patientId={id} />` (sam pobiera dane, Suspense).
- Pulpit (A6): `getFeedbackAlerts({ days?, patientId?, painfulThreshold?, sessionThreshold? })`
  zwraca `FeedbackAlert[]` (typ w `src/lib/feedback.ts`), posortowane po ważności.
  Inny moduł serwerowy z własnym klientem Supabase może użyć `loadFeedbackAlerts(client, practitionerId)`
  z `src/lib/feedback-queries.ts`.
