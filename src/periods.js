import {Choice} from './choices.js'
import {h,ref} from 'vue'

// A page-supplied range always takes precedence over the editable example.
const sample=[
  ['08:00-08:45','08:50-09:35','09:50-10:35','10:40-11:25','11:30-12:15'],
  ['13:45-14:30','14:35-15:20','15:35-16:20','16:25-17:10'],
  ['18:30-19:15','19:25-20:10','20:20-21:05']
]
const pad=n=>String(n).padStart(2,'0')
const number=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60)
const parts=['上午','下午','晚上']
const key='periods-v6'
function saved(){
  try{return typeof GM_getValue==='function'?GM_getValue(key,{}):JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}
}
function persist(value){
  try{
    if(typeof GM_setValue==='function')GM_setValue(key,value)
    else localStorage.setItem(key,JSON.stringify(value))
    return true
  }catch{return false}
}
export function timeTokens(source){
  return [...String(source||'').replace(/：/g,':').matchAll(/([01]?\d|2[0-3]):([0-5]\d)/g)].map(m=>pad(+m[1])+':'+m[2])
}
export function readPeriods(line,offset,start,end,periods){
  const cells=[...new Set(line.slice(0,offset).map(t=>t?.cell).filter(Boolean))]
  const labels=cells.map(c=>[c.innerText,c.title,c.getAttribute('aria-label'),c.dataset.start,c.dataset.end,...[...c.querySelectorAll('[title]')].map(x=>x.title)].filter(Boolean).join(' ')).join(' ')
  const times=[...new Set(timeTokens(labels))]
  const section=/晚间|晚自习|夜间|晚上/.test(labels)?2:/下午/.test(labels)?1:/上午/.test(labels)?0:null
  const combined=end>start && times.length===2
  for(let p=start;p<=end;p++){
    const index=(p-start)*2
    periods.set(p,{section,start:combined?(p===start?times[0]:''):times[index]||'',end:combined?(p===end?times[1]:''):times[index+1]||''})
  }
}
function defaultRange(p,section,rank){
  const range=sample[section]?.[rank]
  return range?range.split('-'):['','']
}
export function scheduleEditor(){
  const overrides=ref(saved()),editing=ref(false),draft=ref([]),message=ref('')
  return model=>{
    const rank=[0,0,0],timeline=[null]
    for(let p=1;p<=model.count;p++){
      const raw=model.periods.get(p)||{},user=overrides.value[p]||{}
      const stamp=raw.start||raw.end
      const section=user.section??raw.section??(stamp?(number(stamp)<750?0:number(stamp)<1080?1:2):(p<=5?0:p<=9?1:2))
      const base=defaultRange(p,section,rank[section]++)
      const duration=base[0]?number(base[1])-number(base[0]):45
      const start=user.start||raw.start||(raw.end?clock(Math.max(0,number(raw.end)-duration)):base[0])
      const finish=user.end||raw.end||(raw.start?clock(Math.min(1439,number(raw.start)+duration)):base[1])
      timeline.push({p,section,start,end:finish,reference:!user.start&&(!raw.start||!raw.end)})
    }
    const estimate=timeline.some(t=>t?.reference)
    const manual=Object.keys(overrides.value).length>0
    const label=estimate?'含参考时间':manual?'已校正时间':'课表时间'
    const format=(from,to)=>[timeline[from]?.start,timeline[to]?.end].filter(Boolean).join('–')||'时间待定'
    const setting=h('button',{type:'button',class:'clock-options',onClick:()=>{
      draft.value=timeline.slice(1).map(({section,start,end})=>({section,start,end}))
      message.value=''
      editing.value=!editing.value
    }},editing.value?'取消校正':label+' · 校正')
    const save=reset=>{
      const next={}
      if(!reset){
        for(const [i,t] of draft.value.entries()){
          if(!t.start||!t.end||t.end<=t.start || (i>0 && (t.start<draft.value[i-1].end || t.section<draft.value[i-1].section))){
            message.value='请检查第 '+(i+1)+' 节的分段和时间，节次应按顺序排列且不重叠。'
            return
          }
          const prev=timeline[i+1]
          if(overrides.value[i+1]||prev.start!==t.start||prev.end!==t.end||prev.section!==t.section)next[i+1]={...t}
        }
      }
      if(!persist(next)){message.value='没有保存成功，请检查浏览器存储权限。';return}
      overrides.value=next
      editing.value=false
    }
    const editor=editing.value?h('div',{class:'time-editor'},[
      h('p','按校区实际作息校正。仅改动的节次保存在本机，未改动的节次优先使用教务课表。'),
      ...draft.value.map((t,i)=>h('div',{class:'time-row'},[
        h('b','第 '+(i+1)+' 节'),
        h(Choice,{label:'第'+(i+1)+'节分段',index:t.section,items:parts.map(text=>({text})),onSelect:i=>t.section=i}),
        ...['start','end'].map((k,n)=>h('input',{type:'time','aria-label':'第'+(i+1)+'节'+(n?'下课':'上课'),value:t[k],onInput:e=>t[k]=e.target.value}))
      ])),message.value?h('p',{role:'alert'},message.value):null,
      h('button',{type:'button',onClick:()=>save(false)},'保存时间'),
      h('button',{type:'button',onClick:()=>save(true)},'清除本地校正')
    ]):null
    return {timeline,format,setting,editor,parts}
  }
}

// The same normalized name selects the same hue across weeks and semesters.
export function courseHue(title){
  const id=title.normalize('NFKC').replace(/\s+/g,'').replace(/[(（](单周|双周|单|双)[)）]$/,'').toLowerCase()
  let hash=2166136261
  for(const c of id)hash=Math.imul(hash^c.codePointAt(0),16777619)
  hash=Math.imul(hash^(hash>>>16),0x7feb352d)
  hash=Math.imul(hash^(hash>>>15),0x846ca68b)
  return ((hash^(hash>>>16))>>>0)%360
}
export function courseStyle(title){
  return {'--course-hue':courseHue(title)}
}
