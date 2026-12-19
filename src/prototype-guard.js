// School pages load jquery.extends.contact-min.js and jquery.zftal.contact-min.js, which
// replace standard methods with incompatible versions: some/filter/every call their callback
// with (index, value), indexOf/lastIndexOf ignore fromIndex, trim removes all whitespace,
// replaceAll turns the pattern into a RegExp and toFixed rounds on its own.
// Chromium userscripts share the page realm, so capture the built-ins before page scripts
// run and restore them before this script starts.
const guardTargets=[
  [Array.prototype,['some','filter','every','indexOf','lastIndexOf']],
  [String.prototype,['trim','replaceAll']],
  [Number.prototype,['toFixed']]
]
const guardIsNative=fn=>{try{return /\{\s*\[native code\]\s*\}/.test(Function.prototype.toString.call(fn))}catch{return false}}
const guardMethods=[]
for(const [proto,names] of guardTargets)for(const name of names){
  const fn=proto[name]
  if(typeof fn==='function'&&guardIsNative(fn))guardMethods.push([proto,name,fn])
}
function guardRestore(){
  for(const [proto,name,fn] of guardMethods)if(proto[name]!==fn){
    try{Object.defineProperty(proto,name,{value:fn,writable:true,configurable:true})}catch{}
  }
}
guardRestore()
document.addEventListener('DOMContentLoaded',guardRestore,true)
window.addEventListener('load',guardRestore,{once:true})
