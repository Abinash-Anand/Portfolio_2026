import { z } from "zod";

// Prop schema helpers. Content entities (projects, experience entries, principles…) are validated in full by the
// content contract before rendering (src/app/application/portfolioContract.ts); here a component only checks that it
// received an object or a list of objects, so a mis-bound path is caught as a diagnostic instead of a crash.

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null && !Array.isArray(value);

export const entity = <T>() => z.custom<T>(isObject, "expected an object (check the binding path)");
export const entities = <T>() => z.custom<readonly T[]>((value) => Array.isArray(value) && value.every(isObject), "expected a list of objects (check the binding path)");
export const text = z.string();
export const optionalText = z.string().optional();
/** True when the bound value exists (an overlay opens while its subject exists). */
export const presence = z.preprocess((value) => value !== undefined && value !== null && value !== false, z.boolean());
