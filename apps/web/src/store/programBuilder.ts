import { create } from "zustand"
import type { TimedExercise } from "@/components/patient/session/model"

export type BuilderExercise = {
  itemId: string
  exerciseId: string
  name: string
  thumbnailUrl: string | null
  animatedGifUrl: string | null
  sets: number
  reps: number | null
  durationSeconds: number | null
  /** null = domyślna przerwa ćwiczenia */
  restSeconds: number | null
  /** Dane ćwiczenia potrzebne do policzenia czasu. */
  timing: TimedExercise
  notes: string
}

export type BuilderContent = {
  contentId: string
  name: string
  type: string
  fileUrl: string | null
  externalUrl: string | null
}

export type BuilderSurvey = {
  surveyId: string
  name: string
  schedule: string  // "on_start" | "on_end" | "weekly"
}

export type BuilderSupplement = {
  supplementId: string
  name: string
  imageUrl: string | null
  price: number | null
  formedsHandle: string
  notes: string
}

type ProgramBuilderState = {
  isOpen: boolean
  programName: string
  exercises: BuilderExercise[]
  contentItems: BuilderContent[]
  surveyItems: BuilderSurvey[]
  supplementItems: BuilderSupplement[]
  open: () => void
  close: () => void
  setOpen: (v: boolean) => void
  setProgramName: (name: string) => void
  addExercise: (ex: Omit<BuilderExercise, "itemId">) => void
  removeExercise: (itemId: string) => void
  updateExercise: (itemId: string, patch: Partial<Omit<BuilderExercise, "itemId" | "exerciseId">>) => void
  addContent: (c: BuilderContent) => void
  removeContent: (contentId: string) => void
  hasExercise: (exerciseId: string) => boolean
  hasContent: (contentId: string) => boolean
  addSurvey: (s: BuilderSurvey) => void
  removeSurvey: (surveyId: string) => void
  hasSurvey: (surveyId: string) => boolean
  addSupplement: (s: BuilderSupplement) => void
  addSupplements: (items: BuilderSupplement[]) => void
  removeSupplement: (supplementId: string) => void
  hasSupplement: (supplementId: string) => boolean
  clearAll: () => void
}

export const useProgramBuilder = create<ProgramBuilderState>((set, get) => ({
  isOpen: false,
  programName: "Program",
  exercises: [],
  contentItems: [],
  surveyItems: [],
  supplementItems: [],
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  setOpen: (v) => set({ isOpen: v }),
  setProgramName: (name) => set({ programName: name }),
  addExercise: (ex) =>
    set((s) => ({
      exercises: [...s.exercises, { ...ex, itemId: `${ex.exerciseId}-${Date.now()}` }],
    })),
  removeExercise: (itemId) =>
    set((s) => ({ exercises: s.exercises.filter((e) => e.itemId !== itemId) })),
  updateExercise: (itemId, patch) =>
    set((s) => ({
      exercises: s.exercises.map((e) => (e.itemId === itemId ? { ...e, ...patch } : e)),
    })),
  addContent: (c) =>
    set((s) => ({
      contentItems: s.contentItems.some((x) => x.contentId === c.contentId)
        ? s.contentItems
        : [...s.contentItems, c],
    })),
  removeContent: (contentId) =>
    set((s) => ({ contentItems: s.contentItems.filter((c) => c.contentId !== contentId) })),
  hasExercise: (exerciseId) => get().exercises.some((e) => e.exerciseId === exerciseId),
  hasContent: (contentId) => get().contentItems.some((c) => c.contentId === contentId),
  addSurvey: (s) =>
    set((state) => ({
      surveyItems: state.surveyItems.some((x) => x.surveyId === s.surveyId)
        ? state.surveyItems
        : [...state.surveyItems, s],
    })),
  removeSurvey: (surveyId) =>
    set((s) => ({ surveyItems: s.surveyItems.filter((x) => x.surveyId !== surveyId) })),
  hasSurvey: (surveyId) => get().surveyItems.some((s) => s.surveyId === surveyId),
  addSupplement: (s) =>
    set((state) => ({
      supplementItems: state.supplementItems.some((x) => x.supplementId === s.supplementId)
        ? state.supplementItems
        : [...state.supplementItems, s],
    })),
  addSupplements: (items) =>
    set((state) => {
      const existing = new Set(state.supplementItems.map((x) => x.supplementId))
      const newItems = items.filter((s) => !existing.has(s.supplementId))
      return newItems.length === 0
        ? state
        : { supplementItems: [...state.supplementItems, ...newItems] }
    }),
  removeSupplement: (supplementId) =>
    set((s) => ({ supplementItems: s.supplementItems.filter((x) => x.supplementId !== supplementId) })),
  hasSupplement: (supplementId) => get().supplementItems.some((s) => s.supplementId === supplementId),
  clearAll: () => set({ exercises: [], contentItems: [], surveyItems: [], supplementItems: [], programName: "Program" }),
}))
