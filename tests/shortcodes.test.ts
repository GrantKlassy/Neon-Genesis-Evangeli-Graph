import { expect, it } from "vitest";
import { shortcodes } from "../web/shortcodes.ts";
import { dataset } from "./fixtures.ts";

it("assigns exactly one compact, unique shortcode to each graph node", () => {
  expect(Object.keys(shortcodes).sort()).toEqual(dataset().nodes().sort());
  const codes = Object.values(shortcodes);
  expect(new Set(codes.map(code => code.toLowerCase())).size).toBe(codes.length);
  for (const code of codes) expect(code).toMatch(/^\S{2,6}$/u);
});

it("uses familiar pilot names and distinguishes Eva units from numbered Angels", () => {
  expect(shortcodes).toMatchObject({ char_shinji: "Shinji", char_asuka: "Asuka", char_rei: "Rei" });
  dataset().forEachNode((key, node) => {
    if (node.kind === "angel") expect(shortcodes[key]).toBe("A" + String(node.number).padStart(2, "0"));
    if (node.kind === "eva" && node.number !== 99) expect(shortcodes[key]).toBe(String(node.number).padStart(2, "0"));
  });
});
