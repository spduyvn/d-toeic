// Dựng phông cho app vào src/app/fonts/: chép Be Vietnam Pro (latin, tiếng Việt) và cắt Noto Sans
// chỉ còn các ký hiệu phiên âm. Chạy: npm install && npm run build (trong thư mục này).
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const here = fileURLToPath(new URL(".", import.meta.url));
const src = (pkg, f) => `${here}node_modules/@fontsource/${pkg}/files/${pkg}-${f}-normal.woff2`;
const out = `${here}../../src/app/fonts/`;
mkdirSync(out, { recursive: true });

const report = (f) => console.log(f, `${(statSync(out + f).size / 1024).toFixed(1)} KB`);
for (const set of ["latin", "vietnamese"]) {
  for (const w of [400, 600, 700]) {
    const f = `be-vietnam-pro-${set}-${w}.woff2`;
    copyFileSync(src("be-vietnam-pro", `${set}-${w}`), out + f);
    report(f);
  }
}

// Ký hiệu nằm ở ba bộ của Noto Sans, mỗi bộ thành một tệp nhỏ.
const IPA = {
  latin: "abcdefghijklmnopqrstuvwxyz /().-æðˈˌ",
  "latin-ext": "ŋɑɒɔəɚɛɜɝɡɪɹɾʃʊʌʒʔˈˌːʰ",
  greek: "θ",
};
for (const [set, text] of Object.entries(IPA)) {
  for (const w of [400, 600]) {
    const f = `noto-ipa-${set}-${w}.woff2`;
    writeFileSync(out + f, await subsetFont(readFileSync(src("noto-sans", `${set}-${w}`)), text, { targetFormat: "woff2" }));
    report(f);
  }
}
copyFileSync(`${here}node_modules/@fontsource/be-vietnam-pro/LICENSE`, `${out}LICENSE-be-vietnam-pro.txt`);
copyFileSync(`${here}node_modules/@fontsource/noto-sans/LICENSE`, `${out}LICENSE-noto-sans.txt`);
