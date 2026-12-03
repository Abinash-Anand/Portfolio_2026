import type { ComponentType, ReactNode } from "react";
import type { z } from "zod";
import type { NodeActions } from "../engine/actions.ts";
import type { SchemaNode } from "../schema/node.ts";

/** What every registered component receives besides its validated props. */
export type BlockContext = {
  readonly actions: NodeActions;
  readonly style?: SchemaNode["style"];
  readonly layout?: SchemaNode["layout"];
  readonly children?: ReactNode;
};

export type BlockProps<P> = P & BlockContext;

export type RegistryEntry = {
  /** Zod schema for the node's props after bindings are resolved. */
  readonly props: z.ZodType;
  readonly component: ComponentType<BlockContext & Record<string, unknown>>;
  /** Triggers the component reports; a node may bind actions to these only. */
  readonly triggers?: readonly string[];
  /** Allowed `style.variant` values. */
  readonly variants?: readonly string[];
  /** Whether the node may have children. */
  readonly children?: boolean;
};

export function defineComponent<S extends z.ZodType>(entry: {
  props: S;
  component: ComponentType<BlockProps<z.infer<S>>>;
  triggers?: readonly string[];
  variants?: readonly string[];
  children?: boolean;
}): RegistryEntry {
  return entry as unknown as RegistryEntry;
}
