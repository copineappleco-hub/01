import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const out=await build({entryPoints:['main.jsx'],write:false,bundle:true,jsx:'automatic',format:'iife',target:['safari16','chrome105'],minify:true,legalComments:'inline',metafile:true,define:{'process.env.NODE_ENV':'"production"'}})
const used=Object.keys(out.metafile.inputs)
for(const component of ['@assistant-ui/react','MobileComposer.tsx','Sources.tsx','@radix-ui/react-collapsible']){
 if(!used.some(x=>x.includes(component))) throw Error('Missing '+component)
 console.log('Included',component)
}
const css=read('style.css','utf8')
let license=read('THIRD-PARTY.txt','utf8')
for(const pkg of ['react','react-dom','@assistant-ui/react','@assistant-ui/core','@radix-ui/react-collapsible','lucide-react','pptxgenjs','jszip']){
 for(const f of ['LICENSE','LICENSE.md','LICENSE.txt'])try{license+='\n\n'+pkg+'\n'+read('node_modules/'+pkg+'/'+f,'utf8');break}catch{}
}
const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#f5f5f5" rx="30"/><path d="M30 36q0-11 11-11h46q11 0 11 11v44q0 11-11 11H58l-23 15 5-15q-10-1-10-11Z" fill="#171819"/><path stroke="white" stroke-width="6" stroke-linecap="round" d="M49 49h31M49 66h19"/></svg>'
const js=(read('node_modules/pptxgenjs/dist/pptxgen.bundle.js','utf8')+'\n;\n'+out.outputFiles[0].text).replace(/<\/script/ig,'<\\/script')
const file='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="拾页"><meta name="mobile-web-app-capable" content="yes"><meta name="theme-color" content="#ffffff"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, nofollow"><title>拾页</title><link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(icon)+'"><style>'+css+'</style></head><body><div id="app"></div><script type="text/plain" id="notices">'+license.replaceAll('<','&lt;')+'</script><script>window.cleanHTML="<!doctype html>"+document.documentElement.outerHTML;\n'+js+'\n</script></body></html>'
mkdirSync('dist',{recursive:true})
write('dist/index.html',file)
console.log('Standalone bytes:',Buffer.byteLength(file))
