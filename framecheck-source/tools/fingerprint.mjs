import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
const base=new URL("../",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("src/captures.json",base)));
const result={};
for(const devices of Object.values(manifest)) for(const themes of Object.values(devices))
  for(const {before,after,diff} of Object.values(themes))
    for(const file of [before,after,diff]) result[file]=createHash("sha256")
      .update(readFileSync(new URL("public/"+file,base))).digest("hex");
writeFileSync(new URL("src/capture-digests.json",base),JSON.stringify(result,null,2)+"\n");
