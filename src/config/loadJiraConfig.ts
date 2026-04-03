import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import type { JiraConfig } from "../integrations/jira/types.js";

const jiraConfigSchema = z.object({
  baseUrl: z.string().url(),
  email: z.string().email(),
  apiToken: z.string().min(1),
  projectKey: z.string().min(1),
  mode: z.enum(["plain", "xray", "zephyr"])
});

export async function loadJiraConfig(path: string): Promise<JiraConfig> {
  const absolutePath = resolve(path);
  const content = await readFile(absolutePath, "utf8");
  const parsed = JSON.parse(content);
  return jiraConfigSchema.parse(parsed);
}
