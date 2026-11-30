import { describe, expect, it, vi } from "vitest"

import { completeWithMagpie, listMagpieModels } from "./magpie-gateway"

describe("Magpie gateway", () => {
  it("reads selectable model IDs from the local catalog", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ data: [{ id: "provider/model" }, { id: "fallback" }, { id: 42 }] }),
      )

    await expect(listMagpieModels(request)).resolves.toEqual(["provider/model", "fallback"])
    expect(request).toHaveBeenCalledWith(
      "http://127.0.0.1:3425/v1/models",
      expect.objectContaining({ redirect: "error" }),
    )
  })

  it("sends the selected model and conversation to the local gateway", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ choices: [{ message: { content: "A local answer" } }] }))
    const messages = [{ role: "user", content: "Hello" }] as const

    await expect(completeWithMagpie("provider/model", messages, request)).resolves.toBe(
      "A local answer",
    )
    expect(request).toHaveBeenCalledWith(
      "http://127.0.0.1:3425/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        redirect: "error",
        body: JSON.stringify({ model: "provider/model", messages, stream: false }),
      }),
    )
  })

  it("reports rejected requests and missing replies as errors", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ choices: [] }))

    await expect(completeWithMagpie("model", [], request)).rejects.toThrow("503")
    await expect(completeWithMagpie("model", [], request)).rejects.toThrow("empty")
  })
})
