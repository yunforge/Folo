const baseURL = "http://127.0.0.1:3425/v1"

export interface MagpieMessage {
  role: "system" | "user" | "assistant"
  content: string
}

async function requestMagpie(
  path: string,
  request: typeof fetch,
  body?: string,
  signal?: AbortSignal,
) {
  const timeout = AbortSignal.timeout(120_000)
  let response: Response
  try {
    response = await request(`${baseURL}/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Authorization: "Bearer magpie-folo",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body,
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch (error) {
    signal?.throwIfAborted()
    throw new Error("Could not reach the local Magpie gateway on port 3425.", { cause: error })
  }
  if (!response.ok) throw new Error(`Magpie request failed (HTTP ${response.status}).`)
  return response.json()
}

export async function listMagpieModels(request: typeof fetch = fetch): Promise<string[]> {
  const { data } = (await requestMagpie("models", request)) as {
    data?: { id?: unknown }[]
  }
  if (!Array.isArray(data)) throw new Error("Magpie returned an invalid model catalog.")
  return data.flatMap(({ id }) => (typeof id === "string" && id ? [id] : []))
}

export async function completeWithMagpie(
  model: string,
  messages: readonly MagpieMessage[],
  request: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<string> {
  const result = (await requestMagpie(
    "chat/completions",
    request,
    JSON.stringify({ model, messages, stream: false }),
    signal,
  )) as { choices?: { message?: { content?: unknown } }[] }
  const content = result.choices?.[0]?.message?.content
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Magpie returned an empty reply.")
  }
  return content.trim()
}
