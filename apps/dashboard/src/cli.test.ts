import { describe, expect, it } from "vitest";

import { readCliArgs } from "./cli.js";

describe("readCliArgs", () => {
  it("drops pnpm passthrough separators while keeping real options intact", () => {
    expect(readCliArgs(["--", "--reseed", "--port", "3111"])).toEqual(["--reseed", "--port", "3111"]);
  });

  it("keeps ordinary args unchanged", () => {
    expect(readCliArgs(["--dataDir", "./tmp", "--idea", "demo"])).toEqual([
      "--dataDir",
      "./tmp",
      "--idea",
      "demo",
    ]);
  });
});
