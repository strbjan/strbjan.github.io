import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const tags = "<link rel=\"stylesheet\" href=\"/site-analytics.css?v=1\">\n<script defer src=\"/site-analytics.js?v=1\"></script>\n";
const notice = "<p class=\"jnstbr-analytics-info\">Audience measurement: page views, device class and source category are counted centrally as aggregates. No tracking cookies, identifiers or URLs are sent for measurement; Do Not Track and Global Privacy Control are respected.</p>";

export function addAnalytics(html) {
  const anchors = ["</head>", '<div id="root"></div>'];
  if (html.includes("/site-analytics.js") || html.includes("jnstbr-analytics-info"))
    throw new Error("Framecheck analytics tags already present; expected clean Vite output.");
  for (const anchor of anchors)
    if (html.split(anchor).length !== 2)
      throw new Error("Framecheck output changed; refusing to guess analytics placement.");
  return html.replace(anchors[0], tags + anchors[0]).replace(anchors[1], anchors[1] + "\n" + notice);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = new URL("../dist/index.html", import.meta.url);
  writeFileSync(target, addAnalytics(readFileSync(target, "utf8")), "utf8");
}
