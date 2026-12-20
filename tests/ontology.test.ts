import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { updateOntology } from "../scripts/update-ontology.ts";

it("keeps the documented ontology synchronized with the schema registry", () => {
  const current = readFileSync("docs/ontology.md", "utf8");
  expect(updateOntology(current), "Refresh generated tables with npm run docs").toBe(current);
});
