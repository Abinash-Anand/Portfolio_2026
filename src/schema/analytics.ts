import { z } from "zod";
import type { AnalyticsEvent } from "../app/application/AnalyticsPort.ts";

// Runtime shape of the analytics events a `track` action may send. Mirrors AnalyticsEvent (AnalyticsPort.ts); the
// `satisfies` check below fails to compile if the two drift apart.
export const AnalyticsEventSchema = z.discriminatedUnion("name", [
  z.object({ name: z.literal("cv_download") }).strict(),
  z.object({ name: z.literal("project_open"), projectIndex: z.number().int().min(0) }).strict(),
  z.object({ name: z.literal("contact_click"), kind: z.enum(["email", "social", "navigation", "calendly"]) }).strict(),
  z.object({ name: z.literal("scroll_depth"), percent: z.union([z.literal(25), z.literal(50), z.literal(75), z.literal(100)]) }).strict(),
  z.object({ name: z.literal("app_error"), kind: z.enum(["error", "unhandledrejection"]) }).strict(),
]);

type Parsed = z.infer<typeof AnalyticsEventSchema>;
export const analyticsSchemaMatches: [Parsed] extends [AnalyticsEvent] ? ([AnalyticsEvent] extends [Parsed] ? true : false) : false = true;
