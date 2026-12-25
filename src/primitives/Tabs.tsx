import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// Tabs in the ARIA tabs pattern (case-study media stage and diagrams, 2026-12-25): arrow keys, Home and End move
// between the tabs and choose them; only the chosen panel is mounted. With one item there is no tab row, only the
// panel, inside a group named `label`. The look comes from the `tabs` and `tabs-panel` classes.

export type TabItem = { readonly id: string; readonly label: string; readonly render: () => ReactNode };

export function Tabs({ label, items, className }: { label: string; items: readonly TabItem[]; className?: string }) {
  const [chosen, setChosen] = useState(items[0]?.id);
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (items.length === 0) return null;
  const active = items.find((item) => item.id === chosen) ?? items[0]!;
  if (items.length === 1) return <div className={className} role="group" aria-label={label}>{active.render()}</div>;
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: items.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = (to + items.length) % items.length;
    setChosen(items[next]!.id);
    tabs.current[next]?.focus();
  };
  return (
    <div className={className} role="group" aria-label={label}>
      <div className="tabs" role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <button key={item.id} ref={(element) => { tabs.current[index] = element; }} type="button" role="tab" id={`${base}-${index}`} aria-controls={`${base}-panel`}
            aria-selected={item.id === active.id} tabIndex={item.id === active.id ? 0 : -1} onClick={() => setChosen(item.id)} onKeyDown={(event) => onKey(event, index)}>
            {item.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${items.indexOf(active)}`} className="tabs-panel">{active.render()}</div>
    </div>
  );
}
