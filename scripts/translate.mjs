import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { parse, stringify } from "yaml";
import { remark } from "remark";
import math from "remark-math";
import gfm from "remark-gfm";
import { visit } from "unist-util-visit";
import { translator } from "./model.mjs";

const input = await readFile(process.argv[2], "utf8");
const match = input.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
if (!match) throw Error("Expected YAML frontmatter");
const data = parse(match[1]);
const body = input.slice(match[0].length);
if (!["en", "es"].includes(data.lang) || !/^[a-z0-9-]+$/.test(data.pair))
  throw Error("Check lang and pair");
const target = data.lang === "en" ? "es" : "en";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const sourceHash = hash(input);
const output =
  "drafts/" + data.pair + "-" + target + "-" + sourceHash.slice(0, 8) + ".md";
const parser = remark().use(math).use(gfm);
const tree = parser.parse(body);
const segments = [];
function structure(tree) {
  const shape = [];
  visit(tree, (node) => {
    if (node.type === "html") throw Error("Translate embedded HTML manually");
    const { type, url, value, identifier } = node;
    shape.push([type, url, identifier, type === "text" ? null : value]);
  });
  return JSON.stringify(shape);
}
const original = structure(tree);
visit(tree, "text", (node, _parentIndex, parent) => {
  if (parent.type === "link" && parent.url === node.value) return;
  if (/\p{L}/u.test(node.value)) segments.push(node);
});
const translate = await translator(data.lang, target);
await mkdir("drafts", { recursive: true });
await mkdir(".cache/segments", { recursive: true });
async function draft(text) {
  if (text.length > 900)
    throw Error("Split long paragraphs before translating");
  const cache = ".cache/segments/" + hash(target + text);
  try {
    return await readFile(cache, "utf8");
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  const result = (await translate(text.trim())).trim();
  if (!result) throw Error("Empty translation");
  const translated = text.replace(text.trim(), () => result);
  await writeFile(cache, translated);
  return translated;
}
data.title = await draft(data.title);
if (data.summary?.trim()) data.summary = await draft(data.summary);
for (const node of segments) node.value = await draft(node.value);
const markdown = parser.stringify(tree);
if (structure(parser.parse(markdown)) !== original)
  throw Error("Markdown structure changed. Review manually.");
Object.assign(data, { lang: target, status: "draft", sourceHash });
await writeFile(output, "---\n" + stringify(data) + "---\n" + markdown, {
  flag: "wx",
});
console.log(
  "Review terminology, alt text, links, slug and formatting in",
  output,
);
