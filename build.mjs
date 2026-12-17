import {build} from 'esbuild'
import {copyFileSync,readdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files=readdirSync('src').filter(f=>/\.(webp|css|bin)$/.test(f)||f==='scene.json')
for(const f of files)copyFileSync('src/'+f,'docs/'+f)
await build({entryPoints:['src/app.js'],bundle:true,minify:true,outfile:'docs/app.js'})
const read=f=>readFileSync('docs/'+f,'utf8')
const version=f=>f+'?v='+createHash('sha256').update(read(f)).digest('hex').slice(0,10)
const shell=readFileSync('src/index.html','utf8')
writeFileSync('docs/index.html',shell.replace('style.css',version('style.css')).replace('app.js',version('app.js')))
if(process.argv.includes('--offline')){
 const data=f=>'data:'+({webp:'image/webp',json:'application/json',bin:'application/octet-stream'})[f.split('.').pop()]+';base64,'+readFileSync('docs/'+f).toString('base64')
 let js=read('app.js')
 for(const file of files)if(!file.endsWith('.css'))js=js.replaceAll('"'+file+'"',()=>'"'+data(file)+'"')
 const html=shell.replace('<link rel=stylesheet href=style.css>',()=>'<style>'+read('style.css').replace('athens.webp',data('athens.webp'))+'</style>').replace('<script type=module src=app.js></script>',()=>'<script>'+js+'</script>')
 writeFileSync('Athena.html',html)
}
