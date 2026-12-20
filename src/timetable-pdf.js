// Local, print-resolution A4 export. Rasterize CJK using the user's fonts so
// neither a font download nor a PDF service is needed.
import {h,ref} from 'vue'
import {MiuixButton} from 'miuix-vue'
import {scheduleEditor,courseHue} from './periods.js'
import {readCourseLists,asCalendar} from './course-list.js'

const W=1754, H=1240, margin=52
const family='"MiSans","HarmonyOS Sans SC","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
const days=['星期一','星期二','星期三','星期四','星期五','星期六','星期日']
const compact=values=>values.filter(Boolean).join('  ·  ')

function draw(model,events,others,week,caption) {
  const canvas=document.createElement('canvas')
  canvas.width=W*2
  canvas.height=H*2
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw Error('浏览器无法创建打印画布')
  ctx.scale(2,2)
  ctx.textBaseline='middle'
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,W,H)
  const ink='#132442',muted='#465b76',blue='#1766d9'
  const font=(size,weight=450)=>{ctx.font=weight+' '+size+'px '+family}
  function box(x,y,w,h,bg,r=0){
    ctx.fillStyle=bg
    ctx.beginPath()
    if(ctx.roundRect)ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2))
    else ctx.rect(x,y,w,h)
    ctx.fill()
  }
  function text(value,x,y,w,size=18,weight=450,color=ink,align='left'){
    if(!value||w<=0)return
    font(size,weight)
    ctx.fillStyle=color
    ctx.textAlign=align
    ctx.fillText(String(value),x,y,w)
  }
  function wrap(string,w,size,weight){
    font(size,weight)
    const result=[]
    let line=''
    for(const ch of string){
      if(line && ctx.measureText(line+ch).width>w){result.push(line);line=''}
      line+=ch
    }
    if(line)result.push(line)
    return result
  }
  const timing=scheduleEditor()(model)
  const count=Math.max(1,model.count,...events.map(e=>e.to))
  const inner=W-2*margin,axis=128,column=(inner-axis)/7
  const extraCols=others.length>3?2:1
  const extraRows=Math.ceil(others.length/extraCols)
  const extraHeight=extraRows?Math.min(345,48+extraRows*36):0
  const top=168, bottom=H-90-extraHeight
  const bands=[]
  for(let p=1;p<=count;p++){
    if(p===1||timing.timeline[p]?.section!==timing.timeline[p-1]?.section)bands.push(p)
  }
  const rowHeight=(bottom-top-12*(bands.length-1))/count
  const y=p=>top+(p-1)*rowHeight+bands.filter(i=>i>1&&i<=p).length*12
  box(margin,47,8,42,blue,4)
  text('个人课表',margin+22,67,215,35,700)
  text(compact([caption,week?'第 '+week+' 教学周':'全部教学周']),margin+215,70,900,21,500,muted)
  text('南京邮电大学',W-margin,67,290,22,600,blue,'right')
  box(margin,105,inner,52,'#e9f1fd',11)
  text('节次 / 时间',margin+axis/2,131,axis-8,17,600,muted,'center')
  days.forEach((d,i)=>text(d,margin+axis+column*(i+.5),131,column-12,20,600,ink,'center'))
  for(let p=1;p<=count;p++){
    const row=timing.timeline[p],a=y(p)
    if(bands.includes(p)&&p>1)box(margin,a-7,inner,2,'#aabdd7')
    box(margin,a,axis-5,rowHeight-3,'#f0f4fa',6)
    text((bands.includes(p)?timing.parts[row?.section]+'  ':'')+'第 '+p+' 节',margin+(axis-5)/2,a+rowHeight*.32,axis-12,Math.min(17,rowHeight*.33),650,ink,'center')
    text(row?.start&&row?.end?row.start+'–'+row.end:'时间待定',margin+(axis-5)/2,a+rowHeight*.68,axis-12,Math.min(16,rowHeight*.30),500,muted,'center')
    for(let i=0;i<7;i++)box(margin+axis+i*column+2,a,column-5,rowHeight-3,'#f7f9fc',5)
  }
  // Interval lanes keep collisions inside the actual teaching periods.
  for(let d=0;d<7;d++){
    const list=events.filter(e=>e.d===d).sort((a,b)=>a.from-b.from||a.to-b.to)
    const clusters=[]
    for(const event of list){
      let group=clusters.at(-1)
      if(!group||group.end<event.from){group={end:event.to,lanes:[]};clusters.push(group)}
      group.end=Math.max(group.end,event.to)
      let lane=group.lanes.find(l=>l.at(-1).to<event.from)
      if(!lane){lane=[];group.lanes.push(lane)}
      lane.push(event)
    }
    for(const group of clusters)group.lanes.forEach((lane,index)=>{
      const laneW=column/group.lanes.length
      for(const e of lane){
        const left=margin+axis+column*d+index*laneW+2
        const a=y(e.from),height=y(e.to)+rowHeight-3-a
        const width=laneW-5,room=compact([e.room,e.teacher])
        const hue=courseHue(e.title)
        ctx.save()
        ctx.beginPath()
        ctx.rect(left,a,width,height)
        ctx.clip()
        box(left,a,width,height,`hsl(${hue} 80% 94%)`,8)
        box(left+3,a+6,4,height-12,`hsl(${hue} 69% 44%)`,2)
        const usable=width-22
        let size=22,lines,total
        for(;size>=8;size-=.5){
          lines=[
            ...wrap(e.title,usable,size,650).map(t=>[t,size,650]),
            ...wrap(room,usable,size*.82,500).map(t=>[t,size*.82,500]),
            ...wrap(e.weeks||'',usable,size*.76,450).map(t=>[t,size*.76,450])
          ]
          total=lines.reduce((sum,line)=>sum+line[1]*1.26,0)
          if(total<=height-9)break
        }
        const scale=Math.min(1,(height-5)/total)
        let cursor=a+(height-total*scale)/2
        for(const [value,fs,weight] of lines){
          const lineHeight=fs*1.26*scale
          text(value,left+14,cursor+lineHeight/2,usable,fs*scale,weight,`hsl(${hue} 70% 25%)`)
          cursor+=lineHeight
        }
        ctx.restore()
      }
    })
  }
  if(!events.length)text('当前范围没有已排时间的课程',W/2,(top+bottom)/2,600,23,500,muted,'center')
  if(extraRows){
    text('其他课程',margin,bottom+25,170,20,650)
    const line=(extraHeight-48)/extraRows
    const unit=inner/extraCols
    others.forEach((row,i)=>{
      const x=margin+i%extraCols*unit,center=bottom+48+(Math.floor(i/extraCols)+.5)*line
      box(x,center-line*.45,unit-6,line*.9,'#f1f5fa',5)
      text(row[0],x+12,center,unit*.39,Math.min(17,line*.62),600)
      text(compact(row.slice(1)),x+unit*.43,center,unit*.54,Math.min(16,line*.6),450,muted)
    })
  }
  box(margin,H-69,inner,1.5,'#d7e0ed')
  const reference=timing.timeline.some(t=>t?.reference)
  text(compact([events.length+' 条排课',others.length?'其他课程 '+others.length+' 门':'',reference?'含参考时间，请以学校作息为准':'']),margin,H-46,inner-250,15,450,muted)
  text('1 / 1',W-margin,H-46,120,16,550,muted,'right')
  return canvas
}

// Offsets are byte counts. The document contains just one page and one local
// JPEG image, with no external references or executable PDF actions.
async function makePDF(canvas){
  const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('图像编码失败')),'image/jpeg',.975))
  const enc=new TextEncoder()
  const parts=[],offsets=[0]
  let length=0
  function append(item){
    const bytes=typeof item==='string'?enc.encode(item):item
    parts.push(bytes)
    length+=bytes.size??bytes.byteLength
  }
  function object(id,body){
    offsets[id]=length
    append(id+' 0 obj\n'+body+'\nendobj\n')
  }
  append('%PDF-1.4\n%âãÏÓ\n')
  object(1,'<< /Type /Catalog /Pages 2 0 R >>')
  object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /P 4 0 R >> >> /Contents 5 0 R >>')
  offsets[4]=length
  append('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size+' >>\nstream\n')
  append(jpeg)
  append('\nendstream\nendobj\n')
  const stream='q\n841.89 0 0 595.28 0 0 cm\n/P Do\nQ\n'
  object(5,'<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream')
  const start=length
  append('xref\n0 6\n0000000000 65535 f \n')
  for(let i=1;i<=5;i++)append(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
  append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n')
  return new Blob(parts,{type:'application/pdf'})
}

function selectedTerm(){
  const choice=(names,word)=>{
    const select=document.querySelector(names)||[...document.querySelectorAll('select')].find(s=>s.getAttribute('aria-label')===word)
    return select?.selectedOptions?.[0]?.textContent?.trim()||''
  }
  return [choice('select#xnm,select[name=xnm]','学年'),choice('select#xqm,select[name=xqm]','学期')].filter(Boolean).join('  ')
}
export function pdfAction(){
  const busy=ref(false),message=ref('')
  async function download(model,week=0,match=()=>true){
    if(busy.value)return
    busy.value=true
    message.value=''
    try{
      const caption=selectedTerm()
      let lists=false
      if(!model){
        lists=true
        const rows=readCourseLists(document)
        model=asCalendar(null,rows)
        if(!model&&rows.length)model={count:12,events:[],periods:new Map(),other:rows.map(r=>[r.name,r.teacher,r.room,r.weeks,r.time])}
      }
      if(!model)throw Error('尚未读到课程，请先查询课表。')
      const events=model.events.filter(e=>match(e,week))
      const other=model.other.filter(row=>!week||!row[3]||match({weeks:row[3]},week))
      const canvas=draw(model,events,other,week,compact([caption,lists?'当前已加载列表':'']))
      const pdf=await makePDF(canvas)
      const url=URL.createObjectURL(pdf)
      const link=document.createElement('a')
      link.href=url
      link.download=['南邮课表',caption,week?'第'+week+'周':'全部教学周'].filter(Boolean).join('-').replace(/[\\/:*?"<>|]/g,'-')+'.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(url),60000)
    }catch(e){message.value=e.message||'无法导出课表，请重试。'}
    finally{busy.value=false}
  }
  return (model,week,match)=>h('span',{class:'ny-print'},[
    h(MiuixButton,{type:'primary',disabled:busy.value,title:model?'导出所选教学周的周一至周日':'导出列表已加载的记录',onClick:()=>download(model,week,match)},()=>busy.value?'正在生成…':'导出单页 PDF'),
    message.value?h('span',{role:'alert'},message.value):null
  ])
}
