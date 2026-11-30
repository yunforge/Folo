import { getStorageNS } from "@follow/utils/ns"
import { atomWithStorage } from "jotai/utils"

import { createAtomHooks } from "~/lib/jotai"

const [, , useStoredModel, , getStoredModel, setMagpieModel] = createAtomHooks(
  atomWithStorage<string>(getStorageNS("magpie-model"), "", undefined, { getOnInit: true }),
)

export const isMagpieAvailable = () => Boolean(window.electron?.ipcRenderer)
export const getMagpieModel = () => (isMagpieAvailable() ? getStoredModel() : "")
export const useMagpieModel = () => {
  const model = useStoredModel()
  return isMagpieAvailable() ? model : ""
}
export { setMagpieModel }

const magpieChatKey = (chatId: string) => getStorageNS(`magpie-chat:${chatId}`)

export const isMagpieChat = (chatId?: string | null) =>
  Boolean(chatId && isMagpieAvailable() && localStorage.getItem(magpieChatKey(chatId)))

export const markMagpieChat = (chatId: string) => localStorage.setItem(magpieChatKey(chatId), "1")
export const clearMagpieChat = (chatId: string) => localStorage.removeItem(magpieChatKey(chatId))
