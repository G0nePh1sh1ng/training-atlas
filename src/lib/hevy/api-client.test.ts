import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getExerciseTemplatesPage, getWorkoutsPage, HevyApiError } from "./api-client";

const workout = {
  id: "w1",
  title: "Upper body",
  description: "private",
  start_time: "2026-12-20T10:00:00Z",
  exercises: [
    {
      title: "Bench",
      exercise_template_id: "T1",
      notes: "private",
      sets: [{ index: 0, type: "normal", weight_kg: 100, reps: 5, rpe: 9 }],
    },
  ],
};

function respond(...responses: Response[]) {
  const fetchMock = vi.fn();
  responses.forEach((response) => fetchMock.mockResolvedValueOnce(response));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Hevy API client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks for one page and leaves notes and descriptions behind", async () => {
    const fetchMock = respond(
      Response.json({ page: 2, page_count: 9, workouts: [workout] }),
    );
    const result = await getWorkoutsPage("token", 2);
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(
      "https://api.hevyapp.com/v1/workouts?page=2&pageSize=10",
    );
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer token");
    expect(result.pageCount).toBe(9);
    expect(JSON.stringify(result)).not.toContain("private");
    expect(result.items[0]?.exercises?.[0]?.sets).toEqual([
      { type: "normal", weight_kg: 100, reps: 5 },
    ]);
  });

  it("keeps the assisting muscles of each exercise", async () => {
    respond(
      Response.json({
        page: 1,
        page_count: 1,
        exercise_templates: [
          {
            id: "T1",
            type: "weight_reps",
            primary_muscle_group: "chest",
            secondary_muscle_groups: ["triceps"],
          },
        ],
      }),
    );
    expect((await getExerciseTemplatesPage("token", 1)).items).toEqual([
      { id: "T1", type: "weight_reps", primary: "chest", secondary: ["triceps"] },
    ]);
  });

  it("reads a missing first page as an empty account, but not a later one", async () => {
    respond(new Response(null, { status: 404 }), new Response(null, { status: 404 }));
    expect(await getWorkoutsPage("token", 1)).toEqual({ pageCount: 0, items: [] });
    await expect(getWorkoutsPage("token", 2)).rejects.toBeInstanceOf(HevyApiError);
  });

  it("retries a server error but never a rate limit", async () => {
    const flaky = respond(
      new Response(null, { status: 503 }),
      Response.json({ page: 1, page_count: 0, workouts: [] }),
    );
    await getWorkoutsPage("token", 1);
    expect(flaky).toHaveBeenCalledTimes(2);

    const limited = respond(new Response(null, { status: 429 }));
    await expect(getWorkoutsPage("token", 1)).rejects.toMatchObject({ status: 429 });
    expect(limited).toHaveBeenCalledTimes(1);
  });
});
