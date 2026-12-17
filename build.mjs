import {build} from 'esbuild'
import {copyFileSync,readdirSync} from 'node:fs'
for(const f of readdirSync('src'))if(/\.(html|png|css|bin)$/.test(f)||f==='scene.json')copyFileSync('src/'+f,'docs/'+f)
await build({entryPoints:['src/app.js'],bundle:true,minify:true,outfile:'docs/app.js'})
