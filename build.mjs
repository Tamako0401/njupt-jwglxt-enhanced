import {build} from 'esbuild'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
fs.mkdirSync('dist',{recursive:true})
const out='dist/njupt-miuix.user.js'
const result=await build({
  entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2021',
  loader:{'.css':'text','.svg':'text'},minify:false,keepNames:true,charset:'utf8',write:false,metafile:true,
  define:{'process.env.NODE_ENV':'"production"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},
  plugins:[{name:'shadow-theme',setup(build){
    build.onLoad({filter:/miuix-vue\.css$/},({path})=>{
      // Apply the library palette in every shadow root, including dialogs mounted later.
      const contents=read(path).replaceAll(':root',':host')
        .replace(/\.m-theme-dark(\{[^}]+\})/,'@media screen and (prefers-color-scheme: dark){:host$1}')
      if(!contents.includes('dark){:host{'))throw Error('miuix-vue dark palette changed')
      return {contents,loader:'text'}
    })
    build.onLoad({filter:/miuix-vue\.js$/},({path})=>{
      // Isolate the library's html theme hook from the host application.
      const contents=read(path).replace(/^typeof document .*document\.documentElement\.classList\.toggle.*$/m,'')
      if(contents.includes('document.documentElement.classList.toggle'))throw Error('theme hook changed')
      return {contents}
    })
  }}]
})
const packages=new Set(Object.keys(result.metafile.inputs).filter(p=>p.startsWith('node_modules/')).map(p=>p.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)[0]))
const licenses=new Map()
for(const pkg of packages){
  const filename=fs.readdirSync(pkg).find(x=>/^license(\..*)?$/i.test(x))
  if(!filename)throw Error(pkg)
  const body=read(pkg+'/'+filename).trim()
  licenses.set(body,[...licenses.get(body)||[],pkg.slice(13)])
}
let notices=read('LICENSE').trim()+'\n\n'+'miuix-vue © 2026 miuix-vue contributors. Modified for Shadow DOM theme isolation. Bundled without minification.\n'
notices+='南京邮电大学校标取自校党委宣传部 https://xcb.njupt.edu.cn/2011/0228/c8090a92519/pagem.htm\n'
for(const [body,names] of licenses)notices+=names.join(', ')+'\n'+body+'\n'
fs.writeFileSync(out,read('src/meta.txt').trim()+'\n'+result.outputFiles[0].text+'\n/*\n'+notices.replaceAll('*/','* /')+'*/\n')
console.log(fs.statSync(out).size+' bytes')
