import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { colors, findNodes, kinds, title, useGraph, type Item, type Model } from "./model.ts";
import { Icon } from "./Icon.tsx";
import mark from "./mark.svg";

const Scene = lazy(async () => ({ default: (await import("./Scene.tsx")).Scene }));

class GraphicsBoundary extends Component<{ children: ReactNode }> {
  override state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  override render() {
    return this.state.error ? <p className="status">3D needs WebGPU or WebGL2.
      {" "}<a href="?backend=webgl2">Try WebGL2</a> or search for a node.</p> : this.props.children;
  }
}

function Dot({ color }: { color: string }) {
  return <span className="dot" style={{ backgroundColor: color }} />;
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
  return <div className="search">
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
      <kbd>/</kbd>
    </div>
    {open && <div id="results" role="listbox" aria-label="Nodes" className="menu" onMouseDown={e => e.preventDefault()}>
      {!results.length && <div className="empty">No matching nodes</div>}
      {results.map((item, i) => <button key={item.key} role="option" id={"result-" + i} tabIndex={-1}
        aria-selected={index === i} onClick={() => choose(item.key)}>
        <Dot color={item.color} />{item.displayName}<small>{title(item.kind)}</small>
      </button>)}
    </div>}
  </div>;
}

function Legend() {
  const { kind, filter } = useGraph();
  const [expanded, setExpanded] = useState(false);
  return <div className="legend" data-expanded={expanded}>
    <button className="legend-toggle" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
      {kind ? <><Dot color={colors[kind]} />{title(kind)}</> : "Legend"}<Icon name="down" size={15} />
    </button>
    <div className="kinds">
      {kinds.map(k => <button key={k} aria-pressed={kind === k}
        className={kind && kind !== k ? "muted" : ""}
        onClick={() => { filter(kind === k ? null : k); setExpanded(false); }}>
        <Dot color={colors[k]} />{title(k)}
      </button>)}
    </div>
  </div>;
}

function Details({ node, model }: { node: Item; model: Model }) {
  const select = useGraph(s => s.select);
  const gate = node.revealedAt;
  const edges = model.graph.mapEdges(node.key, (id, edge, from, to, _a, _b, mutual) => ({
    id, name: title(edge.kind), direction: mutual ? "mutual" : from === node.key ? "arrow" : "back",
    other: model.byId.get(from === node.key ? to : from)!,
  } as const)).sort((a, b) => a.other.displayName.localeCompare(b.other.displayName));
  return <aside aria-label="Node details">
    <div className="info">
      <div className="kind"><Dot color={node.color} />{title(node.kind)}
        <button aria-label="Close details" onClick={() => select(null)}><Icon name="close" /></button>
      </div>
      <h2>{node.displayName}</h2>
      <div className="facts">
        {node.kind === "character" && <span>{node.role}</span>}
        {node.kind === "angel" && <span>Angel {node.number}</span>}
        {node.kind === "magi" && <span>{node.personality}</span>}
        {gate && <span>{gate.kind === "eoe" ? "The End of Evangelion" : "Episode " + gate.episode}</span>}
      </div>
      <a href={node.evageeks} target="_blank" rel="noopener noreferrer">EvaGeeks<Icon name="external" size={16} /></a>
    </div>
    <h3>Connections <span>{node.degree}</span></h3>
    <div className="connections">
      {edges.map(({ id, name, direction, other }) => <button key={id} onClick={() => select(other.key)}>
        <Dot color={other.color} />
        <span>{other.displayName}<small>{name}</small></span>
        <span aria-label={direction === "arrow" ? "Outgoing" : direction === "back" ? "Incoming" : "Mutual"}>
          <Icon name={direction} size={16} />
        </span>
      </button>)}
    </div>
  </aside>;
}

export function App({ model }: { model: Model }) {
  const id = useGraph(s => s.selected);
  const selected = id ? model.byId.get(id) : null;
  return <main data-selected={!!selected}>
    <header>
      <div className="brand">
        <img width="39" height="39" src={mark} alt="" />
        <div><h1>Evangeli-Graph</h1>
          <div className="counts">{model.nodes.length} nodes <span>·</span> {model.graph.size} edges</div>
        </div>
      </div>
      <Search model={model} />
    </header>
    <GraphicsBoundary>
      <Suspense fallback={<p className="status">Loading graph…</p>}><Scene model={model} /></Suspense>
    </GraphicsBoundary>
    {selected ? <Details key={selected.key} node={selected} model={model} /> : <Legend />}
    <footer>
      <span><Icon name="orbit" size={15} />Drag to rotate</span>
      <span><Icon name="mouse" size={15} />Scroll to zoom</span>
      <span><Icon name="pointer" size={15} />Click a node</span>
    </footer>
  </main>;
}
