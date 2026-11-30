import { ipcServices } from "~/lib/client"

export function getMagpieClient() {
  if (!ipcServices) throw new Error("Magpie is available in the Folo desktop app.")
  return ipcServices.magpie
}
