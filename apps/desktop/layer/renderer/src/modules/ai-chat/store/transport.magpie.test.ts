import type { ChatTransport } from "ai"
import { describe, expect, it, vi } from "vitest"

import { createChatTransport } from "./transport"
import type { BizUIMessage } from "./types"

const { getMagpieModel, localChats, sendMagpieChat, getChatSession } = vi.hoisted(() => ({
  getMagpieModel: vi.fn<() => string>(),
  localChats: new Set<string>(),
  sendMagpieChat: vi.fn(),
  getChatSession: vi.fn(),
}))

vi.mock("~/atoms/magpie", () => ({
  getMagpieModel,
  isMagpieChat: (chatId: string) => localChats.has(chatId),
  markMagpieChat: (chatId: string) => localChats.add(chatId),
}))
vi.mock("../atoms/session", () => ({ getAIModelState: () => ({}) }))
vi.mock("../services", () => ({ AIPersistService: { getChatSession } }))
vi.mock("./magpie-transport", () => ({ sendMagpieChat }))

const request: Parameters<ChatTransport<BizUIMessage>["sendMessages"]>[0] = {
  chatId: "local-chat",
  messages: [],
  trigger: "submit-message",
  messageId: undefined,
  abortSignal: undefined,
}

describe("Magpie chat routing", () => {
  it("blocks cloud requests for a Magpie conversation after switching providers", async () => {
    const cloudFetch = vi.spyOn(globalThis, "fetch")
    try {
      const transport = createChatTransport()
      getMagpieModel.mockReturnValue("provider/model")
      await transport.sendMessages(request)
      expect(sendMagpieChat).toHaveBeenCalledWith("provider/model", request, undefined)

      getMagpieModel.mockReturnValue("")
      await expect(transport.sendMessages(request)).rejects.toThrow()
      await expect(transport.reconnectToStream({ chatId: request.chatId })).resolves.toBeNull()
      expect(cloudFetch).not.toHaveBeenCalled()
    } finally {
      cloudFetch.mockRestore()
    }
  })
})
