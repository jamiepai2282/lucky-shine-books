// 讀取單據相片：把圖片交給 Claude，取回日期、金額、商戶等欄位。
// 需要在 Supabase 的 Edge Function Secrets 設定 ANTHROPIC_API_KEY。
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["type", "date", "amount", "currency", "party", "desc", "ref", "category", "method"],
  properties: {
    type: { type: "string", enum: ["expense", "income"] },
    date: { type: "string", description: "YYYY-MM-DD, or empty string if not legible" },
    amount: { type: "number", description: "Grand total actually paid; 0 if not legible" },
    currency: { type: "string", description: "ISO 4217 code such as HKD" },
    party: { type: "string" },
    desc: { type: "string" },
    ref: { type: "string" },
    category: { type: "string" },
    method: { type: "string" },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "no_api_key" }, 503);

  let body: { image?: string; mediaType?: string; categories?: string[]; methods?: string[] };
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const mediaType = String(body.mediaType || "");
  if (!body.image || !/^image\/(jpeg|png|webp|gif)$/.test(mediaType)) return json({ error: "bad_image" }, 400);
  if (body.image.length > 7_000_000) return json({ error: "image_too_large" }, 413);
  const cats = (body.categories || []).map(String).slice(0, 80);
  const methods = (body.methods || []).map(String).slice(0, 20);

  const prompt = `你在幫一家香港有限公司記帳。圖片是一張單據、收據、發票或付款紀錄。請讀取內容並按指定格式回覆：
- type：公司付錢是 expense，公司收錢是 income。
- date：單據上的交易日期，格式 YYYY-MM-DD。香港單據多數是 日/月/年 次序。看不清就填空字串，不要猜。
- amount：實際支付的總金額（含服務費、扣除折扣後），看不清填 0。
- currency：三字母貨幣代碼，香港單據沒有標示時填 HKD。
- party：商戶或對方名稱。
- desc：10 字以內的繁體中文說明，例如「午餐」「文具」。
- ref：發票或收據號碼，沒有就空字串。
- category：必須是以下其中一個：${cats.join("、")}。餐飲類請用與膳食或應酬相關的科目。
- method：看得出就填以下其中一個：${methods.join("、")}；否則空字串。`;

  const client = new Anthropic({ apiKey: key });
  try {
    // deno-lint-ignore no-explicit-any
    const params: any = {
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: body.image } },
          { type: "text", text: prompt },
        ],
      }],
    };
    const res = await client.beta.messages.create(params);
    if (res.stop_reason === "refusal") return json({ error: "refused" }, 422);
    // deno-lint-ignore no-explicit-any
    const text = (res.content as any[]).filter((b) => b.type === "text").map((b) => b.text).join("");
    let out: unknown;
    try { out = JSON.parse(text); } catch { return json({ error: "unreadable" }, 422); }
    return json({ result: out });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "bad_api_key" }, 502);
    if (e instanceof Anthropic.RateLimitError) return json({ error: "rate_limited" }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: "api_error", status: e.status }, 502);
    return json({ error: "failed" }, 500);
  }
});
