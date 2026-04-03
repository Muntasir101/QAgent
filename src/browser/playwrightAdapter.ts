import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import type { PlannedStep, PageState, StepExecutionResult } from "../planner/types.js";

export class PlaywrightAdapter {
  private browser: Browser | undefined;
  private page: Page | undefined;

  async init(baseUrl: string, headless: boolean): Promise<void> {
    this.browser = await chromium.launch({ headless });
    this.page = await this.browser.newPage();
    await this.page.goto(baseUrl, { waitUntil: "networkidle" });
  }

  async capturePageState(): Promise<PageState> {
    const page = this.requirePage();
    const [url, fullHtml, title] = await Promise.all([Promise.resolve(page.url()), page.content(), page.title()]);

    return {
      url,
      fullHtml,
      title
    };
  }

  async executeStep(step: PlannedStep, screenshotsDir: string): Promise<StepExecutionResult> {
    const page = this.requirePage();
    await mkdir(screenshotsDir, { recursive: true });
    const safeId = step.id.replace(/[^a-zA-Z0-9-_]/g, "_");

    try {
      switch (step.actionType) {
        case "navigate": {
          const target = step.inputValue || step.waitFor;
          if (!target) {
            throw new Error("navigate requires inputValue or waitFor URL.");
          }
          await page.goto(target, { waitUntil: "networkidle" });
          break;
        }
        case "click": {
          if (!step.selectorHint) throw new Error("click requires selectorHint.");
          await page.locator(step.selectorHint).first().click();
          break;
        }
        case "fill": {
          if (!step.selectorHint) throw new Error("fill requires selectorHint.");
          await page.locator(step.selectorHint).first().fill(step.inputValue ?? "");
          break;
        }
        case "select": {
          if (!step.selectorHint || !step.inputValue) {
            throw new Error("select requires selectorHint and inputValue.");
          }
          await page.locator(step.selectorHint).first().selectOption(step.inputValue);
          break;
        }
        case "check": {
          if (!step.selectorHint) throw new Error("check requires selectorHint.");
          await page.locator(step.selectorHint).first().check();
          break;
        }
        case "uncheck": {
          if (!step.selectorHint) throw new Error("uncheck requires selectorHint.");
          await page.locator(step.selectorHint).first().uncheck();
          break;
        }
        case "waitFor": {
          if (!step.waitFor && !step.selectorHint) {
            throw new Error("waitFor requires waitFor timeout(ms) or selectorHint.");
          }
          if (step.selectorHint) {
            await page.locator(step.selectorHint).first().waitFor({ state: "visible", timeout: parseTimeout(step.waitFor) });
          } else {
            await page.waitForTimeout(parseTimeout(step.waitFor));
          }
          break;
        }
        case "assert": {
          if (!step.selectorHint && !step.inputValue) {
            throw new Error("assert requires selectorHint or inputValue.");
          }
          if (step.selectorHint) {
            await page.locator(step.selectorHint).first().waitFor({ state: "visible" });
          }
          if (step.inputValue) {
            const content = await page.content();
            if (!content.includes(step.inputValue)) {
              throw new Error(`assert text not found: ${step.inputValue}`);
            }
          }
          break;
        }
        case "extract": {
          if (!step.selectorHint) throw new Error("extract requires selectorHint.");
          const text = (await page.locator(step.selectorHint).first().textContent()) ?? "";
          const screenshotPath = join(screenshotsDir, `${safeId}.png`);
          await page.screenshot({ path: screenshotPath, fullPage: true });
          return {
            stepId: step.id,
            actionType: step.actionType,
            success: true,
            detail: text.trim() ? `extracted: ${text.trim().slice(0, 300)}` : "extracted empty text",
            screenshotPath
          };
        }
      }

      const screenshotPath = join(screenshotsDir, `${safeId}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      return {
        stepId: step.id,
        actionType: step.actionType,
        success: true,
        detail: "step executed",
        screenshotPath
      };
    } catch (error: unknown) {
      let screenshotPath: string | undefined;
      try {
        const failPath = join(screenshotsDir, `${safeId}-failed.png`);
        await page.screenshot({ path: failPath, fullPage: true });
        screenshotPath = failPath;
      } catch {
        // Best-effort; still return the step failure without blocking on screenshot errors.
      }
      return {
        stepId: step.id,
        actionType: step.actionType,
        success: false,
        detail: error instanceof Error ? error.message : String(error),
        screenshotPath
      };
    }
  }

  async dispose(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = undefined;
      this.page = undefined;
    }
  }

  private requirePage(): Page {
    if (!this.page) {
      throw new Error("Browser page is not initialized. Call init() first.");
    }
    return this.page;
  }
}

function parseTimeout(value: string | undefined): number {
  if (!value) return 3000;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? 3000 : Math.max(parsed, 1);
}
