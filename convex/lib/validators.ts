import { v, type Infer } from "convex/values";

// Wire contract for POST /ingest/* — the binding spec is .docs/FAMILY_APP.md.
// Optional fields are omitted, never null. These validators are shared by the
// schema, the ingest mutations and the overview queries.

export const lessonChangeValidator = v.object({
  type: v.union(
    v.literal("cancelled"),
    v.literal("substitution"),
    v.literal("roomChange"),
    v.literal("other"),
  ),
  note: v.optional(v.string()),
});

export const lessonValidator = v.object({
  period: v.number(), // 0 = outside the numbered lessons (afternoon club)
  start: v.optional(v.string()), // "07:30"
  end: v.optional(v.string()),
  subject: v.string(),
  room: v.optional(v.string()),
  teacher: v.optional(v.string()),
  tag: v.optional(v.string()), // e.g. "GTA"
  change: v.optional(lessonChangeValidator),
});

export const eventValidator = v.object({
  title: v.string(),
  start: v.string(), // RFC 3339, or YYYY-MM-DD when allDay
  end: v.optional(v.string()), // RFC 3339, or exclusive YYYY-MM-DD when allDay
  allDay: v.boolean(),
  calendar: v.optional(v.string()),
  location: v.optional(v.string()),
});

export const mealValidator = v.object({
  // only on delivery days
  ordered: v.boolean(), // false = nothing ordered
  title: v.optional(v.string()),
  description: v.optional(v.string()),
});

export const childDayValidator = v.object({
  date: v.string(),
  notices: v.optional(v.array(v.string())),
  timetable: v.array(lessonValidator), // [] on weekends/holidays
  events: v.array(eventValidator),
  meal: v.optional(mealValidator),
});

export const homeworkValidator = v.object({
  subject: v.string(),
  text: v.string(),
  dueDate: v.string(),
});

export const examValidator = v.object({
  subject: v.string(),
  date: v.string(),
  text: v.optional(v.string()),
});

// Fields are exported separately from the object validator so the same shape
// can be used for a mutation's `args` (which needs a property map).
export const childSnapshotFields = {
  childSlug: v.string(),
  days: v.array(childDayValidator), // today … today+6, always 7
  homework: v.array(homeworkValidator),
  exams: v.array(examValidator),
  sourceUpdatedAt: v.number(), // oldest fetch time of the sources behind it
};
export const childSnapshotValidator = v.object(childSnapshotFields);

export const briefingItemValidator = v.object({
  section: v.union(v.literal("tonight"), v.literal("day")),
  icon: v.string(),
  who: v.optional(v.string()),
  color: v.optional(v.string()),
  text: v.string(),
});

// One point of the parents' AI briefing (convex/parentBriefing.ts). `who` is
// a user slug or "familie".
export const parentBriefingItemValidator = v.object({
  who: v.string(),
  emoji: v.string(),
  text: v.string(),
});

export const briefingFields = {
  kind: v.union(v.literal("morning"), v.literal("evening")),
  date: v.string(), // the day it is about: today (morning) / tomorrow (evening)
  text: v.string(), // Markdown, ready to render
  headline: v.optional(v.string()),
  items: v.array(briefingItemValidator),
  ai: v.boolean(), // false = rule-based fallback
  generatedAt: v.number(),
};
export const briefingValidator = v.object(briefingFields);

// Wall-dashboard scenes (Phase 8). Shared by the schema, the scene mutations
// and the GET /dashboard/scenes feed. Unlike the ingest contract above, the
// scene schedule uses explicit null for "does not run on these days".
export const widgetPropsValidator = v.object({
  wide: v.optional(v.boolean()), // clock: wide top card
  hints: v.optional(v.boolean()), // clock: weather tips for the school run
  photo: v.optional(v.boolean()), // clock: weather picture behind the tile; unset = on
  kind: v.optional(v.union(v.literal("today"), v.literal("tomorrow"))), // briefing
  mode: v.optional(
    v.union(v.literal("full"), v.literal("plan"), v.literal("plan-meal")),
  ), // school
  mealDay: v.optional(v.union(v.literal("today"), v.literal("tomorrow"))), // school
});

export const sceneWidgetFields = {
  id: v.string(), // unique per scene
  type: v.string(), // WidgetType; checked against the catalog in ./scenes.ts
  x: v.number(),
  y: v.number(),
  w: v.number(),
  h: v.number(),
  props: v.optional(widgetPropsValidator),
  fallback: v.optional(v.string()), // WidgetType shown when this one is empty
};
export const sceneWidgetValidator = v.object(sceneWidgetFields);

export const sceneStartValidator = v.object({
  schoolDay: v.union(v.string(), v.null()), // "HH:MM" or null = does not run
  weekend: v.union(v.string(), v.null()),
});

// Wall colour world of a layout scene. Unset = the wall decides by time of day.
export const scenePaletteValidator = v.union(
  v.literal("paper"),
  v.literal("board"),
);

// Draft, published stand and version snapshot share one shape.
export const sceneSnapshotFields = {
  name: v.string(),
  start: sceneStartValidator,
  widgets: v.array(sceneWidgetValidator),
  palette: v.optional(scenePaletteValidator), // never stored as null or ""
};
export const sceneSnapshotValidator = v.object(sceneSnapshotFields);

export const scenesFeedSceneValidator = v.object({
  id: v.string(),
  name: v.string(),
  kind: v.union(v.literal("layout"), v.literal("night")),
  start: sceneStartValidator,
  widgets: v.optional(v.array(sceneWidgetValidator)), // absent for night
  palette: v.optional(scenePaletteValidator), // absent for night or when unset
});

export const scenesFeedPreviewValidator = v.object({
  sceneId: v.string(),
  name: v.optional(v.string()), // draft name, the feed lists published scenes only
  until: v.number(), // ms timestamp the preview is valid for
  widgets: v.array(sceneWidgetValidator),
});

// GET /dashboard/scenes response. Pinned by tests/fixtures/dashboard-scenes-v1.json.
export const scenesFeedValidator = v.object({
  version: v.literal(1),
  revision: v.number(),
  grid: v.object({ cols: v.literal(12), rows: v.literal(24) }),
  scenes: v.array(scenesFeedSceneValidator),
  preview: v.optional(scenesFeedPreviewValidator),
});

export type ScenePalette = Infer<typeof scenePaletteValidator>;
export type ChildDay = Infer<typeof childDayValidator>;
export type Lesson = Infer<typeof lessonValidator>;
export type LessonChange = Infer<typeof lessonChangeValidator>;
export type SchoolEvent = Infer<typeof eventValidator>;
export type Meal = Infer<typeof mealValidator>;
export type Homework = Infer<typeof homeworkValidator>;
export type Exam = Infer<typeof examValidator>;
export type ChildSnapshot = Infer<typeof childSnapshotValidator>;
export type BriefingItem = Infer<typeof briefingItemValidator>;
export type Briefing = Infer<typeof briefingValidator>;
export type WidgetProps = Infer<typeof widgetPropsValidator>;
export type SceneWidget = Infer<typeof sceneWidgetValidator>;
export type SceneStart = Infer<typeof sceneStartValidator>;
export type SceneSnapshot = Infer<typeof sceneSnapshotValidator>;
export type ScenesFeedScene = Infer<typeof scenesFeedSceneValidator>;
export type ScenesFeedPreview = Infer<typeof scenesFeedPreviewValidator>;
export type ScenesFeed = Infer<typeof scenesFeedValidator>;
