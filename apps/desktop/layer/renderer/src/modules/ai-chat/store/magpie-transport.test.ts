import type { ChatTransport, UIMessageChunk } from "ai"
import { describe, expect, it, vi } from "vitest"

import { sendMagpieChat } from "./magpie-transport"
import type { BizUIMessage } from "./types"

const { complete, getEntry } = vi.hoisted(() => ({
  complete: vi.fn(),
  getEntry: vi.fn(),
}))

vi.mock("@follow/store/entry/getter", () => ({ getEntry }))
vi.mock("~/modules/magpie/client", () => ({ getMagpieClient: () => ({ complete }) }))

function request(
  parts: BizUIMessage["parts"],
): Parameters<ChatTransport<BizUIMessage>["sendMessages"]>[0] {
  return {
    chatId: "test-chat",
    trigger: "submit-message",
    messageId: undefined,
    abortSignal: undefined,
    messages: [{ id: "user-message", role: "user", parts, createdAt: new Date() }],
  }
}

describe("Magpie chat transport", () => {
  it("sends rich-text prompts and only the readable article text", async () => {
    getEntry.mockReturnValue({
      title: "Library",
      content: "<p>Opens at ten</p><script>secret()</script>",
    })
    complete.mockResolvedValueOnce("It opens at ten.")
    const stream = await sendMagpieChat(
      "provider/model",
      request([
        { type: "data-rich-text", data: { text: "When does it open?", state: "{}" } },
        { type: "data-block", data: [{ id: "entry", type: "mainEntry", value: "library" }] },
      ]),
    )

    expect(complete).toHaveBeenLastCalledWith("provider/model", [
      expect.objectContaining({ role: "system" }),
      { role: "user", content: "When does it open?\n\nArticle: Library\nOpens at ten" },
    ])
    const chunks: UIMessageChunk[] = []
    for await (const chunk of stream) chunks.push(chunk)
    expect(chunks.map((chunk) => chunk.type)).toEqual([
      "start",
      "text-start",
      "text-delta",
      "text-end",
      "finish",
    ])
    expect(chunks[2]).toMatchObject({ type: "text-delta", delta: "It opens at ten." })
  })

  it("does not send a request for unsupported feed context", async () => {
    complete.mockClear()
    await expect(
      sendMagpieChat(
        "provider/model",
        request([
          { type: "text", text: "Summarize this feed" },
          { type: "data-block", data: [{ id: "feed", type: "mainFeed", value: "feed-id" }] },
        ]),
      ),
    ).rejects.toThrow()
    expect(complete).not.toHaveBeenCalled()
  })
})
