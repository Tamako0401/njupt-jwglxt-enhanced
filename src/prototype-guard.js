// School pages load jquery.extends.contact-min.js and jquery.zftal.contact-min.js, which
// replace standard methods with incompatible versions: some/filter/every call their callback
// with (index, value), indexOf/lastIndexOf ignore fromIndex, trim removes all whitespace,
// replaceAll turns the pattern into a RegExp and toFixed rounds on its own.
// Chromium userscripts share the page realm, so capture the built-ins before page scripts
// run and restore them before this script starts.
const guardTargets=[
  [Array.prototype,['map','some','filter','every','indexOf','lastIndexOf']],
  [String.prototype,['trim','replaceAll']],
  [Number.prototype,['toFixed']]
]
const guardIsNative=fn=>{try{return /\{\s*\[native code\]\s*\}/.test(Function.prototype.toString.call(fn))}catch{return false}}
const guardMethods=[]
const missing=[]
for(const [proto,names] of guardTargets)for(const name of names){
  const fn=proto[name]
  if(typeof fn!=='function')continue
  if(guardIsNative(fn))guardMethods.push([proto,name,fn])
  else missing.push([proto,name])
}
export function guardRestore(){
  // A late userscript injection may miss the original built-ins. Only borrow
  // missing methods, once, and never create a frame on login or SSO pages.
  if(missing.length){
    const frame=document.createElement('iframe')
    frame.hidden=true
    try{
      document.documentElement.append(frame)
      for(const [proto,name] of missing){
        const fn=frame.contentWindow?.[proto.constructor.name]?.prototype?.[name]
        if(guardIsNative(fn))guardMethods.push([proto,name,fn])
      }
    }catch{}finally{frame.remove();missing.length=0}
  }
  for(const [proto,name,fn] of guardMethods)if(proto[name]!==fn){
    try{Object.defineProperty(proto,name,{value:fn,writable:true,configurable:true})}catch{}
  }
}
