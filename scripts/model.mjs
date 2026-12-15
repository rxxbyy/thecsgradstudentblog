import { pipeline } from "@huggingface/transformers";
export async function translator(from, to) {
  const model = await pipeline(
    "translation",
    "Xenova/opus-mt-" + from + "-" + to,
    { dtype: "q8", cache_dir: ".cache/models" },
  );
  return async (text) =>
    (await model(text, { max_new_tokens: 512 }))[0].translation_text;
}
