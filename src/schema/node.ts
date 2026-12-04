import { z } from "zod";

// The node contract (SCHEMA_DRIVEN_ARCHITECTURE.md §2). A page is a tree of nodes; every node names a registered
// component `type`, carries only semantic tokens in `layout`/`style`, literal `props`, data `bind`ings and declarative
// `actions`. Nothing here can carry CSS, class names, markup or code.

export const nodeId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "node ids are lowercase words joined by hyphens");
export const componentType = z.string().regex(/^[a-z]+(?:_[a-z]+)*$/, "component types are lowercase words joined by underscores");
const token = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/**
 * A data path: `content.a.b`, `site.x`, `$params.slug`, `$item.metadata.title`, `$index`, `$modal.<id>`, with an
 * optional collection filter `[field.path=<path or literal>]` after a segment, e.g.
 * `content.projects[metadata.slug=$params.slug]`.
 */
export const dataPath = z.string().regex(
  /^(?:content|site|\$params|\$route|\$item|\$index|\$modal)(?:\.[A-Za-z0-9_-]+(?:\[[A-Za-z0-9_.-]+=[$A-Za-z0-9_.-]+\])?)*$/,
  "a data path such as content.projects or $params.slug",
);

export const motionToken = z.enum(["scene", "reveal", "none"]);
export const spaceToken = z.enum(["none", "xs", "sm", "md", "lg", "xl"]);

export const LayoutSchema = z
  .object({
    columns: z.number().int().min(1).max(12).optional(),
    span: z.number().int().min(1).max(12).optional(),
    gap: spaceToken.optional(),
    align: z.enum(["start", "center", "end", "stretch"]).optional(),
  })
  .strict();

export const StyleSchema = z
  .object({
    variant: token.optional(),
    tone: z.enum(["light", "dark"]).optional(),
    padding: spaceToken.optional(),
    motion: motionToken.optional(),
  })
  .strict();

/** Values inside an action may reference the trigger's payload (`$item…`, `$index`) or data paths. */
const actionValue = z.union([z.string(), z.number(), z.boolean()]);

/**
 * Declarative effects. `navigate`/`back` drive the router; `openModal`/`closeModal` drive overlay nodes; `track` sends
 * a typed analytics event; `openExternal` and `scrollTo` cover links and in-page anchors.
 */
export const ActionSchema = z.discriminatedUnion("type", [
  z.object({ trigger: z.string(), type: z.literal("navigate"), to: z.string().min(1), overlay: z.boolean().optional() }).strict(),
  z.object({ trigger: z.string(), type: z.literal("back"), fallback: z.string().startsWith("/") }).strict(),
  z.object({ trigger: z.string(), type: z.literal("openModal"), modal: nodeId, item: dataPath }).strict(),
  z.object({ trigger: z.string(), type: z.literal("closeModal"), modal: nodeId }).strict(),
  z.object({ trigger: z.string(), type: z.literal("track"), event: z.record(z.string(), actionValue) }).strict(),
  z.object({ trigger: z.string(), type: z.literal("openExternal"), href: z.string().min(1) }).strict(),
  z.object({ trigger: z.string(), type: z.literal("scrollTo"), target: nodeId }).strict(),
]);
export type Action = z.infer<typeof ActionSchema>;

export type SchemaNode = {
  id: string;
  type: string;
  layout?: z.infer<typeof LayoutSchema>;
  style?: z.infer<typeof StyleSchema>;
  props?: Record<string, unknown>;
  bind?: Record<string, string>;
  actions?: Action[];
  children?: SchemaNode[];
  /** Renders the node only while this data path holds a value (not empty: no [], "", {}, null or false). */
  visibleWhen?: string;
  /** Set by the dashboard's page editor: the node is kept in the page but not rendered. */
  hidden?: boolean;
};

export const NodeSchema: z.ZodType<SchemaNode> = z.lazy(() =>
  z
    .object({
      id: nodeId,
      type: componentType,
      layout: LayoutSchema.optional(),
      style: StyleSchema.optional(),
      props: z.record(z.string(), z.unknown()).optional(),
      // "..." spreads an object into the props; "$item" scopes a value for this node's children.
      bind: z.record(z.string().regex(/^(?:\.\.\.|\$item|[a-zA-Z][a-zA-Z0-9]*)$/), dataPath).optional(),
      actions: z.array(ActionSchema).optional(),
      children: z.array(NodeSchema).optional(),
      visibleWhen: dataPath.optional(),
      hidden: z.boolean().optional(),
    })
    .strict(),
);
