import { Buffer } from "node:buffer";
import type { JiraConfig, JiraIssue } from "./types.js";

interface SearchResponse {
  issues: Array<{
    key: string;
    fields: {
      summary?: string;
      description?: unknown;
      labels?: string[];
      issuetype?: { name?: string };
      priority?: { name?: string };
    };
  }>;
}

export class JiraClient {
  constructor(private readonly config: JiraConfig) {}

  async searchIssues(jql: string, maxResults = 20): Promise<JiraIssue[]> {
    const payload = await this.request<SearchResponse>("/rest/api/3/search", {
      method: "POST",
      body: JSON.stringify({
        jql,
        maxResults,
        fields: ["summary", "description", "labels", "issuetype", "priority"]
      })
    });

    return payload.issues.map((issue) => ({
      key: issue.key,
      summary: issue.fields.summary ?? "",
      description: parseJiraDescription(issue.fields.description),
      labels: issue.fields.labels ?? [],
      issueType: issue.fields.issuetype?.name,
      priority: issue.fields.priority?.name
    }));
  }

  async addComment(issueKey: string, body: string): Promise<void> {
    await this.request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`, {
      method: "POST",
      body: JSON.stringify({
        body: {
          type: "doc",
          version: 1,
          content: [{ type: "paragraph", content: [{ type: "text", text: body }] }]
        }
      })
    });
  }

  async createIssue(summary: string, description: string, issueType = "Task"): Promise<string> {
    const payload = await this.request<{ key: string }>("/rest/api/3/issue", {
      method: "POST",
      body: JSON.stringify({
        fields: {
          project: { key: this.config.projectKey },
          summary,
          issuetype: { name: issueType },
          description: {
            type: "doc",
            version: 1,
            content: [{ type: "paragraph", content: [{ type: "text", text: description }] }]
          }
        }
      })
    });
    return payload.key;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(new URL(path, this.config.baseUrl), {
      ...init,
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.config.email}:${this.config.apiToken}`).toString("base64")}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init?.headers ?? {})
      }
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Jira API error ${response.status}: ${text}`);
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }
}

function parseJiraDescription(raw: unknown): string {
  if (!raw || typeof raw !== "object") {
    return "";
  }
  const doc = raw as { content?: Array<{ content?: Array<{ text?: string }> }> };
  return (doc.content ?? [])
    .flatMap((node) => node.content ?? [])
    .map((token) => token.text ?? "")
    .join(" ")
    .trim();
}
