import { useEntry } from "@follow/store/entry/hooks"
import { cn } from "@follow/utils/utils"
import { useTranslation } from "react-i18next"

import { useShowAISummary } from "~/atoms/ai-summary"
import { isMagpieAvailable, useMagpieModel } from "~/atoms/magpie"
import { useEntryIsInReadabilitySuccess } from "~/atoms/readability"
import { setAIPanelVisibility, useAIPanelVisibility } from "~/atoms/settings/ai"
import { useActionLanguage } from "~/atoms/settings/general"
import { AISummaryCardBase } from "~/components/ui/ai-summary-card"
import { useArticleSummary } from "~/modules/magpie/article"

export function AISummary({ entryId }: { entryId: string }) {
  const { t } = useTranslation()
  const desktop = isMagpieAvailable()
  const summarySetting = useEntry(entryId, (state) => state.settings?.summary)
  const isInReadabilitySuccess = useEntryIsInReadabilitySuccess(entryId)
  const showAISummary = useShowAISummary(summarySetting)

  const magpieModel = useMagpieModel()
  const actionLanguage = useActionLanguage()

  // AI Chat panel state
  const isAIPanelVisible = useAIPanelVisibility()

  const summary = useArticleSummary({
    actionLanguage,
    entryId,
    target: isInReadabilitySuccess ? "readabilityContent" : "content",
    enabled: showAISummary,
  })

  // Ask AI only opens the AI panel, so it is left out while the panel is open, including a fixed
  // panel next to the entry once its chat has messages
  const shouldShowAskAI = !isAIPanelVisible

  const handleAskAI = () => {
    setAIPanelVisibility(true)
  }

  if (!showAISummary) {
    return null
  }

  return (
    <AISummaryCardBase
      content={summary.data}
      isLoading={summary.isLoading}
      // Only a finished summary belongs in an exported PDF, not its loading, upgrade or empty state
      className={cn("my-8", !summary.data && "print:hidden")}
      title={t("entry_content.ai_summary")}
      showAskAIButton={shouldShowAskAI}
      onAskAI={handleAskAI}
      error={summary.error}
      footerContent={
        desktop && (!magpieModel || summary.error) ? (
          <p role="alert" className="mt-2 text-sm text-red">
            {summary.error?.message || t("magpie.select_model", { ns: "ai" })}
          </p>
        ) : undefined
      }
    />
  )
}
