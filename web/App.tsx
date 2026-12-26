import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { findNodes, title, useGraph, type Item, type Model } from "./model.ts";
import { Icon } from "./Icon.tsx";

const Scene = lazy(async () => ({ default: (await import("./Scene.tsx")).Scene }));

class GraphicsBoundary extends Component<{ children: ReactNode }> {
  override state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  override render() {
    return this.state.error ? <p className="status">3D needs WebGPU or WebGL2.
      {" "}<a href="?backend=webgl2">Try WebGL2</a> or search for a node.</p> : this.props.children;
  }
}

function Dot({ node }: { node: Item }) {
  const background = node.kind === "eva"
    ? `linear-gradient(155deg, ${node.color} 60%, ${node.accent} 60%)`
    : node.color;
  return <span className="dot" style={{ background }} />;
}

function Search({ model }: { model: Model }) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = findNodes(model.nodes, query);
  const select = useGraph(s => s.select);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.key === "/" && event.target !== input.current) {
        event.preventDefault();
        input.current?.focus();
      }
      if (event.key === "Escape") {
        if (document.activeElement === input.current) input.current?.blur();
        else select(null);
      }
    }
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [select]);
  function choose(key: string) {
    select(key);
    input.current?.blur();
  }
  return <div className="search" title="Search nodes (/)">
    <div className="field">
      <Icon name="search" />
      <input ref={input} placeholder="Search nodes" aria-label="Search nodes" role="combobox"
        aria-expanded={open} aria-controls="results" autoComplete="off"
        aria-activedescendant={open && results[index] ? "result-" + index : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); setIndex(0); setQuery(""); }}
        value={query} onChange={e => { setQuery(e.target.value); setIndex(0); }}
        onKeyDown={e => {
          if (e.key === "Enter" && results[index]) choose(results[index].key);
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
            e.preventDefault();
            const next = (index + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
            setIndex(next);
            document.getElementById("result-" + next)?.scrollIntoView({ block: "nearest" });
          }
        }} />
    </div>
    {open && <div id="results" role="listbox" aria-label="Nodes" className="menu" onMouseDown={e => e.preventDefault()}>
      {!results.length && <div className="empty">No matching nodes</div>}
      {results.map((item, i) => <button key={item.key} role="option" id={"result-" + i} tabIndex={-1}
        aria-selected={index === i} onClick={() => choose(item.key)}>
        <Dot node={item} />{item.displayName}<small>{title(item.kind)}</small>
      </button>)}
    </div>}
  </div>;
}

function Timeline({ node }: { node: Extract<Item, { kind: "character" }> }) {
  const { appearances, milestones } = node;
  const first = appearances[0]!, last = appearances.at(-1)!;
  const order = (episode: string | number) => typeof episode === "number" ? episode : episode === "25′" ? 27 : 28;
  const events = [
    { episode: first, label: first === last ? "Only TV appearance" : "Introduced" },
    ...milestones,
    ...(first === last ? [] : [{ episode: last, label: "Last TV appearance" }]),
  ].sort((a, b) => order(a.episode) - order(b.episode));
  return <ol className="timeline" aria-label="Timeline">
    {events.map(({ episode, label }) => (
      <li key={episode + label}>
        <span>{typeof episode === "number" ? "Ep. " + String(episode).padStart(2, "0") : "EoE " + episode}</span>
        {label}
      </li>
    ))}
  </ol>;
}

function Details({ node, model }: { node: Item; model: Model }) {
  const select = useGraph(s => s.select);
  const gate = node.kind === "character" ? undefined : node.revealedAt;
  const edges = model.graph.mapEdges(node.key, (id, edge, from, to, _a, _b, mutual) => ({
    id, name: title(edge.kind), direction: mutual ? "mutual" : from === node.key ? "arrow" : "back",
    other: model.byId.get(from === node.key ? to : from)!,
  } as const)).sort((a, b) => a.other.displayName.localeCompare(b.other.displayName));
  return <aside aria-label="Node details" style={{ "--accent": node.accent } as React.CSSProperties}>
    <div className="info">
      <div className="kind"><Dot node={node} />{title(node.kind)}
        <button aria-label="Close details" onClick={() => select(null)}><Icon name="close" /></button>
      </div>
      <h2>{node.displayName}</h2>
    </div>
    <div className="detail-scroll">
      <div className="facts">
        {node.kind === "character" && <>
          <span>{node.role}</span>
          <span>{node.appearances.length} TV {node.appearances.length === 1 ? "episode" : "episodes"}</span>
        </>}
        {node.kind === "angel" && <span>Angel {node.number}</span>}
        {node.kind === "magi" && <span>{node.personality}</span>}
        {gate && <span>{gate.kind === "eoe" ? "The End of Evangelion" : "Episode " + gate.episode}</span>}
      </div>
      {node.kind === "character" && <Timeline node={node} />}
      <a href={node.evageeks} target="_blank" rel="noopener noreferrer">EvaGeeks<Icon name="external" size={16} /></a>
      <h3>Connections <span>{node.degree}</span></h3>
      <div className="connections">
        {edges.map(({ id, name, direction, other }) => <button key={id} onClick={() => select(other.key)}>
          <Dot node={other} />
          <span>{other.displayName}<small>{name}</small></span>
          <span aria-label={direction === "arrow" ? "Outgoing" : direction === "back" ? "Incoming" : "Mutual"}>
            <Icon name={direction} size={16} />
          </span>
        </button>)}
      </div>
    </div>
  </aside>;
}

export function App({ model }: { model: Model }) {
  const id = useGraph(s => s.selected);
  const selected = id ? model.byId.get(id) : null;
  return <main data-selected={!!selected}>
    <Search model={model} />
    <GraphicsBoundary>
      <Suspense fallback={<p className="status">Loading graph…</p>}><Scene model={model} /></Suspense>
    </GraphicsBoundary>
    {selected && <Details key={selected.key} node={selected} model={model} />}
  </main>;
}
