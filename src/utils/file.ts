import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export async function readUtf8(path: string): Promise<string> {
  const absolutePath = resolve(path);
  return readFile(absolutePath, "utf8");
}

export function normalizeScenarioText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}
