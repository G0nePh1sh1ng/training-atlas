import { afterEach, describe, expect, it, vi } from "vitest";
import { loadPages } from "./store";

function serve(answer: (page: number, tries: number) => Response) {
  const tries = new Map<number, number>();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) => {
      const page = Number(path.split("=")[1]);
      tries.set(page, (tries.get(page) ?? 0) + 1);
      return answer(page, tries.get(page)!);
    }),
  );
}
const page = (number: number) => Response.json({ pageCount: 12, items: [number] });

describe("loading a history page by page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("tries a lost page again and keeps the order", async () => {
    serve((number, tries) =>
      number === 5 && tries === 1
        ? Response.json({ error: "lost" }, { status: 502 })
        : page(number),
    );
    expect(await loadPages<number>("/x")).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
    );
  });

  it("reports no progress after it has failed", async () => {
    serve((number) =>
      number === 3
        ? Response.json({ error: "slow down" }, { status: 503 })
        : page(number),
    );
    const progress = vi.fn();
    await expect(loadPages("/x", progress)).rejects.toThrow("slow down");
    const calls = progress.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(progress).toHaveBeenCalledTimes(calls);
  });
});
