import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "./style.css";
import { App } from "./App.tsx";
import { makeModel } from "./model.ts";

const root = createRoot(document.getElementById("root")!);
async function load(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  return response.json();
}

Promise.all([load("./graph.json"), load("./positions.json")])
  .then(([data, positions]) => root.render(<App model={makeModel(data, positions)} />))
  .catch(() => root.render(<p>Graph unavailable. <a href="./">Reload</a></p>));
