import {h} from 'vue'
import {icon} from './panel.js'
import {independentNav} from './workspace.js'
import workspaceCSS from './workspace.css'

export function specialHeading(host,glyph){
  const topLevel=document.documentElement.hasAttribute('data-ny-special-nav')
  const nav=topLevel?independentNav(icon):null
  const style=document.createElement('style')
  style.textContent=workspaceCSS
  host.shadowRoot.prepend(style)
  return ()=>h('div',{class:'page-heading'},[
    h('h1',[icon(glyph,24),document.title.trim()||document.querySelector('#show-head .navbar-brand')?.textContent.trim()]),nav?.()
  ])
}
