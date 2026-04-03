import "dotenv/config";

import { loadJiraConfig } from "../config/loadJiraConfig.js";
import { syncJiraIssueToTests } from "../sync/jiraSyncService.js";

async function run(): Promise<void> {
  const configPath = process.argv[2] ?? "config/jira.config.json";
  const issueKey = process.argv[3];
  if (!issueKey) {
    throw new Error("Missing issue key. Usage: npm run jira:sync -- config/jira.config.json PROJ-123");
  }

  const config = await loadJiraConfig(configPath);
  await syncJiraIssueToTests(config, issueKey);
  console.log(`Jira sync complete for ${issueKey} using mode "${config.mode}".`);
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`syncJira failed: ${message}`);
  process.exitCode = 1;
});
