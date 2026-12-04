import { Component, useContext, type ErrorInfo, type ReactNode } from "react";
import type { SchemaNode } from "../schema/node.ts";
import type { RegistryEntry } from "../registry/types.ts";
import { isVisibleValue, resolvePath, type Scope } from "./bindings.ts";
import { createNodeActions } from "./actions.ts";
import { MotionContext, ScopeContext, useEngine } from "./context.ts";

// Recursive renderer: node → registry entry → resolved bindings → validated props → component. Any problem with one
// node (unknown type, invalid props, unsupported trigger or variant, a render error) degrades that node only: a
// visible diagnostic in development, nothing in production.

const development = import.meta.env.DEV;
const reported = new Set<string>();

function Diagnostic({ node, problem }: { node: SchemaNode; problem: string }) {
  if (!reported.has(`${node.id}:${problem}`)) {
    reported.add(`${node.id}:${problem}`);
    console.error(`[schema] node "${node.id}" (${node.type}): ${problem}`);
  }
  if (!development) return null;
  return (
    <div className="schema-diagnostic" role="alert">
      <strong>{`${node.type} · ${node.id}`}</strong>
      <span>{problem}</span>
    </div>
  );
}

class NodeBoundary extends Component<{ node: SchemaNode; children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  componentDidCatch(_: unknown, info: ErrorInfo) {
    if (development) console.debug(info.componentStack);
  }
  render() {
    return this.state.error ? <Diagnostic node={this.props.node} problem={`render failed: ${this.state.error}`} /> : this.props.children;
  }
}

/** Props from `props`, `bind` ("..." spreads an object) and the scope the node's children see ("$item"). */
export function bindNode(node: SchemaNode, scope: Scope): { props: Record<string, unknown>; scope: Scope } {
  let nodeScope = scope;
  const itemPath = node.bind?.$item;
  if (itemPath) nodeScope = { ...scope, item: resolvePath(itemPath, scope) };
  const props: Record<string, unknown> = { ...node.props };
  for (const [key, path] of Object.entries(node.bind ?? {})) {
    if (key === "$item") continue;
    const value = resolvePath(path, nodeScope);
    if (key === "...") {
      if (value && typeof value === "object") Object.assign(props, value);
    } else props[key] = value;
  }
  return { props, scope: nodeScope };
}

/** Problems that make a node unrenderable whatever the data. */
export function staticProblems(node: SchemaNode, entry: RegistryEntry | undefined): string | null {
  if (!entry) return "unregistered component type";
  const unsupported = node.actions?.find((action) => !entry.triggers?.includes(action.trigger));
  if (unsupported) return `unsupported trigger ${unsupported.trigger}`;
  if (node.style?.variant && !entry.variants?.includes(node.style.variant)) return `unsupported variant ${node.style.variant}`;
  if (node.children?.length && !entry.children) return "this component takes no children";
  return null;
}

function formatIssue(issue: { path: PropertyKey[]; message: string }): string {
  return `${issue.path.map(String).join(".") || "props"}: ${issue.message}`;
}

function NodeView({ node, registry }: { node: SchemaNode; registry: Readonly<Record<string, RegistryEntry>> }) {
  const scope = useContext(ScopeContext);
  const inherited = useContext(MotionContext);
  const engine = useEngine();
  if (node.hidden) return null;
  if (node.visibleWhen) {
    const value = resolvePath(node.visibleWhen, scope);
    if (!isVisibleValue(value)) return null;
  }
  const entry = registry[node.type];
  const problem = staticProblems(node, entry);
  if (problem || !entry) return <Diagnostic node={node} problem={problem ?? "unregistered component type"} />;
  const bound = bindNode(node, scope);
  const parsed = entry.props.safeParse(bound.props);
  if (!parsed.success) return <Diagnostic node={node} problem={formatIssue(parsed.error.issues[0]!)} />;
  const actions = createNodeActions(node.actions ?? [], bound.scope, engine);
  const children = node.children?.length ? (
    <ScopeContext.Provider value={bound.scope}>
      <SchemaNodes nodes={node.children} registry={registry} />
    </ScopeContext.Provider>
  ) : undefined;
  const Rendered = entry.component;
  return (
    <MotionContext.Provider value={node.style?.motion ?? inherited}>
      <NodeBoundary node={node}>
        <Rendered {...(parsed.data as Record<string, unknown>)} actions={actions} style={node.style} layout={node.layout}>
          {children}
        </Rendered>
      </NodeBoundary>
    </MotionContext.Provider>
  );
}

export function SchemaNodes({ nodes, registry }: { nodes: readonly SchemaNode[]; registry: Readonly<Record<string, RegistryEntry>> }) {
  return (
    <>
      {nodes.map((node) => (
        <NodeView key={node.id} node={node} registry={registry} />
      ))}
    </>
  );
}
