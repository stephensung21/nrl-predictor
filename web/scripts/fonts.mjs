// Fetches Chillax, the site's one typeface, into app/fonts/ before `next dev` and `next build`.
//
// The files aren't in the repo on purpose. Fontshare's licence (ITF Free Font License 2.0) lets us host
// the fonts on our own site but not pass the files on through a public repository, and this one is public.
// They are used exactly as Fontshare serves them: the licence also rules out subsetting or converting them.

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const CDN = "https://cdn.fontshare.com/wf/";
const DIR = new URL("../app/fonts/", import.meta.url);
const FONTS = {
  "chillax-500.woff2": {
    path: "XASL35KKT35X3ACCBCOQKKABSR6AT3FX/6MU5BWUUPHCFUHM2F3E3QPQGKXCVBUOO/WZY5PMNTII6NKOB2TTIAX7QVAWMSY2DQ.woff2",
    sha256: "66011a95eed59e55eed49fc75a3aac277d4c42e5b3040ff55ea559588051daba",
  },
  "chillax-600.woff2": {
    path: "2T24MWUOKZU65SZJ33GPRGNOKE4KPOBX/T6LIXZJIPB23UDPMTIKURYWSZLXZBJ3A/THF5L6EHVL4N4NNE3GYDZNZSHABL5CH5.woff2",
    sha256: "974d6085abacf1cb806922482efd026256d3d64b708e5c095559c1dd62f18f56",
  },
};

const hash = (data) => createHash("sha256").update(data).digest("hex");

await mkdir(DIR, { recursive: true });
for (const [name, { path, sha256 }] of Object.entries(FONTS)) {
  const file = new URL(name, DIR);
  const have = await readFile(file).catch(() => null);
  if (have && hash(have) === sha256) continue;
  const res = await fetch(CDN + path);
  if (!res.ok) throw new Error(`Couldn't download ${name} from Fontshare: HTTP ${res.status}`);
  const data = Buffer.from(await res.arrayBuffer());
  if (hash(data) !== sha256) throw new Error(`${name} from Fontshare isn't the file this site was designed with (its checksum changed).`);
  await writeFile(file, data);
  console.log(`fetched ${name}`);
}
