const maxBytes = 32 * 1024;

export async function readJsonBody(
  req: Request,
): Promise<{ data: unknown } | { error: Response }> {
  const fail = (status: number, error: string) => ({
    error: Response.json(
      { error },
      { status, headers: { "Cache-Control": "no-store" } },
    ),
  });
  const type = req.headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (type !== "application/json")
    return fail(415, "Отправьте данные в формате JSON");
  const tooLarge = () => fail(413, "Размер запроса превышает 32 КБ");
  const length = req.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes))
    return /^\d+$/.test(length)
      ? tooLarge()
      : fail(400, "Некорректный размер запроса");
  if (!req.body) return fail(400, "Некорректный JSON");
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let json = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => undefined);
        return tooLarge();
      }
      json += decoder.decode(chunk.value, { stream: true });
    }
    return { data: JSON.parse(json + decoder.decode()) };
  } catch {
    return fail(400, "Некорректный JSON");
  } finally {
    reader.releaseLock();
  }
}
