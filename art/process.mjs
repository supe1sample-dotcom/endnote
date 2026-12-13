import sharp from "sharp";
import { readdirSync } from "node:fs";
const dir = "public/images/";
for (const [id, names] of Object.entries({
  a3b: ["hero-desktop"],
  127: ["hero-mobile"],
  "83f": [
    "dress-class11-boys",
    "dress-class11-girls",
    "dress-class12-boys",
    "dress-class12-girls",
  ],
  "56e": [
    "farewell-memories",
    "dj-atmosphere",
    "photography-atmosphere",
    "champagne-fabric",
  ],
})) {
  const im = sharp(
    "art/" + readdirSync("art").find((x) => x.startsWith("exec-" + id)),
  );
  const { width: w, height: h } = await im.metadata();
  console.log(id, w, h);
  for (const [i, name] of names.entries()) {
    let part = im.clone();
    if (names.length > 1)
      part.extract({
        left: ((i % 2) * w) / 2 + 5,
        top: (Math.floor(i / 2) * h) / 2 + 5,
        width: w / 2 - 10,
        height: h / 2 - 10,
      });
    await part.webp({ quality: 86 }).toFile(dir + name + ".webp");
    if (names.length > 1)
      await part
        .clone()
        .resize(360)
        .webp()
        .toFile(dir + name + "-sm.webp");
  }
}
await sharp(dir + "hero-desktop.webp")
  .resize(1200, 630)
  .composite([{ input: "public/branding/logo.png" }])
  .webp()
  .toFile(dir + "social-preview.webp");
await sharp(dir + "champagne-fabric.webp")
  .resize(1000, 400)
  .webp()
  .toFile(dir + "closing-background.webp");
