import { describe, expect, it } from "vitest";
import { handleSlideAssetApi } from "./github-assets.server";

describe("github-assets.server API guardrails", () => {
  it("ignores unrelated routes so SSR handles them normally", async () => {
    const res = await handleSlideAssetApi(new Request("http://localhost:3000/slides"));
    expect(res).toBeNull();
  });

  it("rejects unauthenticated requests to asset endpoints with 401", async () => {
    const statusRes = await handleSlideAssetApi(
      new Request("http://localhost:3000/api/slides/asset-status", { method: "GET" }),
    );
    expect(statusRes?.status).toBe(401);

    const uploadRes = await handleSlideAssetApi(
      new Request("http://localhost:3000/api/slides/upload-image", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fileName: "test.png", mimeType: "image/png", dataBase64: "abc" }),
      }),
    );
    expect(uploadRes?.status).toBe(401);

    const deleteRes = await handleSlideAssetApi(
      new Request("http://localhost:3000/api/slides/delete-image", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ src: "/uploads/lessons/class-1/lesson-1/a.png" }),
      }),
    );
    expect(deleteRes?.status).toBe(401);
  });

  it("blocks path traversal on /uploads/lessons/ asset reads", async () => {
    const res = await handleSlideAssetApi(
      new Request("http://localhost:3000/uploads/lessons/../../package.json", { method: "GET" }),
    );
    expect(res).toBeNull();
  });
});
