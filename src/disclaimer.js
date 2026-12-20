import {schoolSite} from './site.js'
import {createApp,h} from 'vue'
import {MiuixButton} from 'miuix-vue'

// Show once per userscript installation, independent of script version. This is deliberately a
// different key and lifecycle from the seven-day menu compatibility warning.
const key='njupt:usageNotice:1'
export function usageNotice(root,read,save){
  if(window!==window.top||!schoolSite)return null
  try{
    if(read(key,false)||typeof GM_getValue!=='function'&&localStorage.getItem(key)==='1')return null
  }catch{}
  const node=document.createElement('div')
  node.className='desktop ny-disclaimer'
  const style=document.createElement('style')
  style.textContent=noticeCSS
  root.append(style,node)
  return new Promise(resolve=>{
    let done=false
    const app=createApp({render(){
      return h('dialog',{class:'usage-notice','aria-labelledby':'usage-title','aria-describedby':'usage-summary',
        onCancel:e=>e.preventDefault()},[
        h('div',{class:'usage-symbol','aria-hidden':'true'},'!'),
        h('h2',{id:'usage-title'},'使用提示与免责声明'),
        h('p',{id:'usage-summary'},'本脚本由第三方开发，仅用于改善页面显示与操作体验，不能替代学校原版教务系统。'),
        h('p','学校页面变化、网络延迟或脚本解析错误，可能导致显示与实际结果不一致，出现选课未成功、漏选、多选或误退等情况。'),
        h('div',{class:'usage-check'},[
          h('strong','选课后请到原版教务系统核对'),
          h('p','在 Tampermonkey 中停用本脚本，刷新页面，核对已选课程、教学班、志愿顺序和提交状态。最终结果以学校系统记录为准。')
        ]),
        h('p',{class:'usage-liability'},'请自行判断并承担使用风险。在法律允许的范围内，作者对使用本脚本造成的误操作及其后果不承担责任。'),
        h(MiuixButton,{type:'primary',onClick:accept},()=>'我已知晓')
      ])
    }})
    function accept(){
      if(done)return
      done=true
      const dialog=node.querySelector('dialog')
      if(dialog.open)dialog.close()
      app.unmount()
      node.remove()
      style.remove()
      resolve()
    }
    app.mount(node)
    node.querySelector('dialog').showModal()
    // Closing the page without pressing the button still counts as a visit.
    save(key,true)
    try{if(typeof GM_getValue!=='function')localStorage.setItem(key,'1')}catch{}
  })
}
const noticeCSS=
'.desktop.ny-disclaimer{display:contents}'+
'.usage-notice{box-sizing:border-box;width:min(465px,calc(100vw - 30px));max-height:calc(100dvh - 36px);overflow:auto;overscroll-behavior:contain;margin:auto;background:var(--ny-surface);color:var(--ny-text);padding:26px;border:0;border-radius:26px;box-shadow:0 24px 84px #14243833;font:15px/1.65 MiSans,"Microsoft YaHei",system-ui,sans-serif;text-align:left}'+
'.usage-notice::backdrop{background:var(--ny-overlay);backdrop-filter:blur(4px)}'+
'.usage-symbol{display:grid;place-items:center;border-radius:16px;width:44px;height:44px;background:var(--ny-warning-bg);color:var(--ny-warning);font:700 25px/1 system-ui;margin:0 auto 14px}'+
'.usage-notice h2{color:inherit;text-align:center;font-size:21px;font-weight:650;margin:0 0 14px}'+
'.usage-notice p{color:var(--ny-body);line-height:1.65;margin:10px 0;font-size:14px}'+
'.usage-check{border-radius:16px;background:var(--ny-tint);padding:13px 16px;margin:16px 0 12px;color:var(--ny-blue)}'+
'.usage-check p{color:var(--ny-body);margin:4px 0 0}'+
'.usage-notice .usage-liability{font-size:13px;color:var(--ny-sub);margin-bottom:19px}'+
'.usage-notice .m-button{width:100%;height:46px;min-height:46px;display:flex;border-radius:15px;background:var(--ny-primary);color:white;font-size:16px}'+
'@media(max-width:480px){.usage-notice{padding:20px}.usage-notice h2{font-size:20px}}'
