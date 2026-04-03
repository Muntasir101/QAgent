import { JiraClient } from "./jiraClient.js";
import { PlainJiraPublisher } from "./providers/plainPublisher.js";
import { XrayPublisher } from "./providers/xrayPublisher.js";
import { ZephyrPublisher } from "./providers/zephyrPublisher.js";
import type { JiraConfig, JiraTestPublisher } from "./types.js";

export function createJiraPublisher(config: JiraConfig): JiraTestPublisher {
  const client = new JiraClient(config);
  switch (config.mode) {
    case "plain":
      return new PlainJiraPublisher(client);
    case "xray":
      return new XrayPublisher(client);
    case "zephyr":
      return new ZephyrPublisher(client);
    default:
      return new PlainJiraPublisher(client);
  }
}
