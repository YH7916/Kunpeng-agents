import { chromium, type Page } from "playwright";

export interface PublishDraftInput {
  body: string;
  bodySelector?: string | undefined;
  destinationUrl: string;
  prefillStrategy: "dom-selectors" | "query-params";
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

  public async openDraft(input: PublishDraftInput): Promise<PublishDraftResult> {
    const browser = await chromium.launch({
      headless: this.options.headless ?? false,
      ...(typeof this.options.slowMoMs === "number" ? { slowMo: this.options.slowMoMs } : {}),
    });
    const page = await browser.newPage();

    try {
      await page.goto(input.destinationUrl, {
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

      if (this.options.keepOpen ?? !this.options.headless) {
        return {
          destinationUrl: input.destinationUrl,
          filledFields:
            input.prefillStrategy === "dom-selectors"
              ? ["title", "body", ...(input.runIdSelector ? ["runId"] : [])]
              : ["title", "body"],
          status: "opened",
        };
      }

      await browser.close();

      return {
        destinationUrl: input.destinationUrl,
        filledFields:
          input.prefillStrategy === "dom-selectors"
            ? ["title", "body", ...(input.runIdSelector ? ["runId"] : [])]
            : ["title", "body"],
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
