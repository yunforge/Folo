import { isFreeRole } from "@follow/constants"
import { useEntry, usePrefetchEntryDetail } from "@follow/store/entry/hooks"
import { useEntryTranslation, usePrefetchEntryTranslation } from "@follow/store/translation/hooks"
import { useUserRole } from "@follow/store/user/hooks"
import { tracker } from "@follow/tracker"
import { createElement, useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { useShowAITranslation } from "~/atoms/ai-translation"
import { isMagpieAvailable, useMagpieModel } from "~/atoms/magpie"
import { useEntryIsInReadability, useEntryIsInReadabilitySuccess } from "~/atoms/readability"
import { useActionLanguage, useGeneralSettingKey } from "~/atoms/settings/general"
import { useModalStack } from "~/components/ui/modal/stacked/hooks"
import { useMagpieTranslation } from "~/modules/magpie/article"

import { ImageGalleryContent } from "./components/ImageGalleryContent"

export const useGalleryModal = () => {
  const { present } = useModalStack()
  const { t } = useTranslation()
  return useCallback(
    (entryId?: string) => {
      if (!entryId) {
        // this should not happen unless there is a bug in the code
        toast.error(t("entry_content.invalid_entry_id"))
        return
      }
      tracker.entryContentHeaderImageGalleryClick({
        feedId: entryId,
      })
      present({
        title: t("entry_actions.image_gallery"),
        content: () => createElement(ImageGalleryContent, { entryId }),
        max: true,
        clickOutsideToDismiss: true,
      })
    },
    [present, t],
  )
}

export const useEntryContent = (entryId: string) => {
  const entry = useEntry(entryId, (state) => {
    const { inboxHandle, content, readabilityContent, settings } = state
    return { inboxId: inboxHandle, content, readabilityContent, translation: settings?.translation }
  })
  const { error, data, isPending } = usePrefetchEntryDetail(entryId)

  const isInReadabilityMode = useEntryIsInReadability(entryId)
  const isReadabilitySuccess = useEntryIsInReadabilitySuccess(entryId)

  const model = useMagpieModel()
  const desktop = isMagpieAvailable()
  const enableTranslation = useShowAITranslation(Boolean(entry?.translation))
  const userRole = useUserRole()
  const shouldPrefetchTranslation = enableTranslation && !isFreeRole(userRole)
  const actionLanguage = useActionLanguage()
  const translationMode = useGeneralSettingKey("translationMode")
  const contentTranslated = useEntryTranslation({
    entryId,
    language: actionLanguage,
    enabled: enableTranslation,
  })
  const target = isReadabilitySuccess ? "readabilityContent" : "content"
  usePrefetchEntryTranslation({
    skip: desktop,
    entryIds: [entryId],
    enabled: shouldPrefetchTranslation,
    language: actionLanguage,
    withContent: true,
    target,
    mode: translationMode,
  })

  const localTranslation = useMagpieTranslation({
    entryId,
    language: actionLanguage,
    target,
    enabled: enableTranslation,
    bilingual: translationMode === "bilingual",
  })

  return useMemo(() => {
    const entryContent = isInReadabilityMode
      ? entry?.readabilityContent
      : (entry?.content ?? data?.content)
    const translatedContent = isInReadabilityMode
      ? contentTranslated?.readabilityContent
      : contentTranslated?.content
    const content =
      (desktop ? enableTranslation && localTranslation.data : translatedContent) || entryContent
    return {
      content,
      error,
      isPending,
      localTranslatedContent: model && enableTranslation ? localTranslation.data : undefined,
      translationError: model && enableTranslation ? localTranslation.error : null,
    }
  }, [
    model,
    desktop,
    enableTranslation,
    localTranslation.data,
    localTranslation.error,
    contentTranslated?.content,
    contentTranslated?.readabilityContent,
    data?.content,
    entry?.content,
    error,
    isInReadabilityMode,
    isPending,
    entry?.readabilityContent,
  ])
}

export const useEntryMediaInfo = (entryId: string) => {
  // Select the media array itself so unrelated entry writes keep the same
  // reference, then derive the map from it.
  const media = useEntry(entryId, (entry) => entry.media)
  return useMemo(
    () =>
      Object.fromEntries(
        media
          ?.filter((m) => m.type === "photo")
          .map((cur) => [
            cur.url,
            {
              width: cur.width,
              height: cur.height,
            },
          ]) ?? [],
      ),
    [media],
  )
}
