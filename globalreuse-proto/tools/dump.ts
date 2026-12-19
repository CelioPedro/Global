import { chromium } from "C:/Users/celio/.claude/skills/reanimate/scripts/node_modules/playwright/index.mjs";
import { pathToFileURL } from "url";
const b = await chromium.launch(); const ctx = await b.newContext({ javaScriptEnabled: false }); const p = await ctx.newPage();
await p.goto(pathToFileURL(process.argv[2]).href);
console.log(await p.evaluate(() => {
  const out: string[] = [];
  const path = (e: Element) => { const parts: string[] = []; let x: Element | null = e; while (x && x.tagName !== "BODY" && parts.length < 3) { parts.unshift(x.tagName.toLowerCase() + (x.classList[0] ? "." + x.classList[0] : "")); x = x.parentElement; } return parts.join(" > "); };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) { const t = n.textContent!.trim(); if (t && !["SCRIPT","STYLE"].includes(n.parentElement!.tagName)) out.push(path(n.parentElement!) + "  ::  " + t.slice(0, 90)); }
  document.querySelectorAll("img[src], video[src], source[src], [style*=background-image]").forEach((e) => out.push("MEDIA " + path(e) + " :: " + (e.getAttribute("src") || e.getAttribute("style")!.match(/url\(([^)]*)\)/)?.[1])));
  return out.join("\n");
}));
await b.close();
