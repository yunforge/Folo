import { Label } from "@follow/components/ui/label/index.js"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@follow/components/ui/select/index.js"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { setMagpieModel, useMagpieModel } from "~/atoms/magpie"
import { getMagpieClient } from "~/modules/magpie/client"

export function MagpieSection() {
  const { t } = useTranslation("ai")
  const selectedModel = useMagpieModel()
  const { data, isError } = useQuery({
    queryKey: ["magpie-models"],
    queryFn: () => getMagpieClient().listModels(),
    retry: false,
    networkMode: "always",
  })
  const models = [...new Set([...(data ?? []), selectedModel])].filter(Boolean)

  return (
    <section className="space-y-2">
      <Label htmlFor="magpie-model">{t("magpie.model")}</Label>
      <p className="text-sm text-text-secondary">{t("magpie.description")}</p>
      <Select value={selectedModel} onValueChange={setMagpieModel} disabled={models.length === 0}>
        <SelectTrigger id="magpie-model" className="max-w-full">
          <SelectValue placeholder={t("magpie.select_model")} />
        </SelectTrigger>
        <SelectContent>
          {models.map((model) => (
            <SelectItem
              key={model}
              value={model}
              className="focus:bg-fill-secondary focus:text-text data-[highlighted]:bg-fill-secondary data-[highlighted]:text-text"
            >
              {model}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isError && (
        <p role="alert" className="text-sm text-red">
          {t("magpie.unavailable")}
        </p>
      )}
    </section>
  )
}
