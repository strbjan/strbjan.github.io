"""Populate change regions from the public diff captures using the same JS as local imports."""
import json, subprocess
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[1]
src=root/"src/captures.json"
data=json.loads(src.read_text())
code="""import fs from 'node:fs'; import {locateChanges} from './src/pixels.js';
console.log(JSON.stringify(locateChanges(fs.readFileSync(0),+process.argv[1],+process.argv[2])));"""
for case in data.values():
    for device in case.values():
        for pair in device.values():
            if pair["pct"]==0:
                pair["regions"]=[]
                continue
            with Image.open(root/"public"/pair["diff"]) as im:
                pair["regions"]=json.loads(subprocess.check_output(
                    ["node","--input-type=module","-e",code,str(im.width),str(im.height)],
                    input=im.convert("RGBA").tobytes(),cwd=root))
src.write_text(json.dumps(data,indent=2)+"\n")
