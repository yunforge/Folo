import { getIpcContext, IpcMethod, IpcService } from "electron-ipc-decorator"

import type { MagpieMessage } from "./magpie-gateway"
import { completeWithMagpie, listMagpieModels } from "./magpie-gateway"

export class MagpieService extends IpcService {
  static override readonly groupName = "magpie"

  private readonly requests = new Map<string, AbortController>()

  @IpcMethod()
  listModels() {
    return listMagpieModels()
  }

  @IpcMethod()
  async complete(model: string, messages: MagpieMessage[], requestId?: string) {
    if (!requestId) return completeWithMagpie(model, messages)

    const key = `${getIpcContext().sender.id}:${requestId}`
    if (this.requests.has(key)) throw new Error("This Magpie request is already running.")
    const controller = new AbortController()
    this.requests.set(key, controller)
    try {
      return await completeWithMagpie(model, messages, fetch, controller.signal)
    } finally {
      this.requests.delete(key)
    }
  }

  @IpcMethod()
  cancel(requestId: string) {
    const key = `${getIpcContext().sender.id}:${requestId}`
    this.requests.get(key)?.abort()
  }
}
