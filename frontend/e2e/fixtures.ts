import type { Page } from "@playwright/test";
import { edge, node } from "../src/test/fixtures";
import type { FeedInfo, GraphView, NodeDetails, PathResult } from "../src/types";

/** Two packs and a few loose nodes; curl reaches libc through libssl. */
export const VIEW: GraphView = {
  nodes: [
    node("pack:net", { label: "net", kind: "package", is_pack: true, member_count: 3 }),
    node("pack:base", { label: "base", kind: "package", is_pack: true, member_count: 2 }),
    node("curl", { kind: "binary" }),
    node("libcurl", { parent: "pack:net" }),
    node("libssl", { parent: "pack:net" }),
    node("libssh2", { parent: "pack:net" }),
    node("libc", { parent: "pack:base" }),
    node("libz", { parent: "pack:base" }),
    node("sshd", { kind: "service" }),
    node("strace", { kind: "tool" }),
  ],
  edges: [
    edge("curl", "libcurl", "dynamic"),
    edge("curl", "libssl", "dynamic"),
    edge("libcurl", "libssh2", "dynamic"),
    edge("libcurl", "libz", "static"),
    edge("libssh2", "libssl", "dynamic"),
    edge("libssl", "libc", "dynamic"),
    edge("libz", "libc", "dynamic"),
    edge("sshd", "libssl", "dynamic"),
    edge("strace", "libc", "static"),
  ],
};

const FEEDS: FeedInfo[] = [
  { id: "demo", label: "Demo galaxy", description: "", kind: "demo", available: true },
];

const library = (id: string) => ({ id, label: id, kind: "library" });

const CURL: NodeDetails = {
  id: "curl",
  label: "curl",
  kind: "binary",
  attrs: { version: "8.0.0" },
  is_pack: false,
  parent: null,
  members: [],
  deps: [
    { ...library("libcurl"), link_type: "dynamic" },
    { ...library("libssl"), link_type: "dynamic" },
  ],
  reverse_deps: [],
  edges_in: 0,
  edges_out: 2,
  edge_attrs: { link_type: { dynamic: 2 } },
  hops_deep: 4,
};

const CURL_TO_LIBC: PathResult = {
  source: "curl",
  target: "libc",
  direction: "forward",
  hops: 2,
  path_count: 1,
  paths: [[{ id: "curl", label: "curl", kind: "binary" }, library("libssl"), library("libc")]],
  truncated: false,
  highlight_nodes: ["curl", "libssl", "libc"],
  highlight_edges: [
    { source: "curl", target: "libssl" },
    { source: "libssl", target: "libc" },
  ],
};

const API: Record<string, unknown> = {
  "/api/graph": VIEW,
  "/api/feeds": FEEDS,
  "/api/node/curl": CURL,
  "/api/path": CURL_TO_LIBC,
};

/** Serve the API from fixtures and keep the page off the network (web fonts). */
export async function mockNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "fonts.googleapis.com") {
      return route.fulfill({ contentType: "text/css", body: "" });
    }
    if (url.hostname !== "localhost") return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const json = API[url.pathname];
    return json
      ? route.fulfill({ json })
      : route.fulfill({ status: 404, json: { detail: "not in the fixtures" } });
  });
}
