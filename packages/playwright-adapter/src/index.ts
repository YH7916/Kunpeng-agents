import { chromium, type Page } from "playwright";

export interface PublishDraftInput {
  body: string;
  bodySelector?: string | undefined;
  destinationUrl: string;
  prefillStrategy: "dom-selectors" | "query-params";
  queryDefaults?: Record<string, string> | undefined;
  queryParams?: { title: string; body: string; runId?: string | undefined } | undefined;
  runId: string;
  runIdSelector?: string | undefined;
  targetLabel: string;
  titleSelector?: string | undefined;
  title: string;
}

export interface PublishDraftResult {
  destinationUrl: string;
  filledFields: string[];
  status: "opened";
}

export interface PlaywrightPublishAdapterOptions {
  headless?: boolean | undefined;
  keepOpen?: boolean | undefined;
  slowMoMs?: number | undefined;
}

export class PlaywrightPublishAdapter {
  public constructor(private readonly options: PlaywrightPublishAdapterOptions = {}) {}

  private resolveQueryPrefillUrl(input: PublishDraftInput): string {
    if (input.prefillStrategy !== "query-params") {
      return input.destinationUrl;
    }

    if (!input.queryParams) {
      throw new Error("Query param prefill requires queryParams.");
    }

    const url = new URL(input.destinationUrl);

    for (const [key, value] of Object.entries(input.queryDefaults ?? {})) {
      if (key.length === 0 || typeof value !== "string" || value.length === 0) {
        continue;
      }

      url.searchParams.set(key, value);
    }

    url.searchParams.set(input.queryParams.title, input.title);
    url.searchParams.set(input.queryParams.body, input.body);

    if (input.queryParams.runId && input.runId.length > 0) {
      url.searchParams.set(input.queryParams.runId, input.runId);
    }

    return url.toString();
  }

  public async openDraft(input: PublishDraftInput): Promise<PublishDraftResult> {
    const browser = await chromium.launch({
      headless: this.options.headless ?? false,
      ...(typeof this.options.slowMoMs === "number" ? { slowMo: this.options.slowMoMs } : {}),
    });
    const page = await browser.newPage();

    try {
      const destinationUrl = this.resolveQueryPrefillUrl(input);

      await page.goto(destinationUrl, {
        waitUntil: "domcontentloaded",
      });

      if (input.prefillStrategy === "dom-selectors") {
        if (!input.titleSelector || !input.bodySelector) {
          throw new Error("DOM selector prefill requires titleSelector and bodySelector.");
        }

        await this.fillRequiredField(page, input.titleSelector, input.title);
        await this.fillRequiredField(page, input.bodySelector, input.body);

        if (input.runIdSelector) {
          await this.fillOptionalField(page, input.runIdSelector, input.runId);
        }
      }

      const filledFields =
        input.prefillStrategy === "dom-selectors"
          ? ["title", "body", ...(input.runIdSelector ? ["runId"] : [])]
          : ["title", "body", ...(input.queryParams?.runId ? ["runId"] : [])];

      if (this.options.keepOpen ?? !this.options.headless) {
        return {
          destinationUrl,
          filledFields,
          status: "opened",
        };
      }

      await browser.close();

      return {
        destinationUrl,
        filledFields,
        status: "opened",
      };
    } catch (error) {
      await browser.close();
      throw error;
    }
  }

  private async fillRequiredField(
    page: Page,
    selector: string,
    value: string,
  ): Promise<void> {
    const field = page.locator(selector);

    if ((await field.count()) === 0) {
      throw new Error(`Expected destination page to include required field: ${selector}`);
    }

    await field.fill(value);
  }

  private async fillOptionalField(
    page: Page,
    selector: string,
    value: string,
  ): Promise<void> {
    const field = page.locator(selector);

    if ((await field.count()) === 0) {
      return;
    }

    await field.fill(value);
  }
}
