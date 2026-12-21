'use strict'
const one=q=>document.querySelector(q)
const menu=one('.menu')
const nav=one('nav')
function toggleMenu(open){
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'收起导航':'展开导航')
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{
  if(!menu.contains(e.target)) toggleMenu(false)
})
const filters=[...document.querySelectorAll('[data-topic]')]
function setCategory(topic){
  for(const f of filters) f.setAttribute('aria-pressed',String(f.dataset.topic===topic))
  for(const a of document.querySelectorAll('[data-category]')) a.hidden=topic!=='全部'&&topic!==a.dataset.category
}
for (const f of filters) f.onclick=()=>setCategory(f.dataset.topic)
const copy=one('#copy')
if(copy) copy.onclick=async()=>{
  const message=copy.querySelector('span')
  try{
    await navigator.clipboard.writeText(one('link[rel=canonical]').href)
    message.textContent='已复制'
    setTimeout(()=>message.textContent='复制链接',1800)
  }catch(error){
    console.error('[share]',error)
    message.textContent='复制失败，请复制地址栏链接'
  }
}
const dialog=one('#find'),query=one('#find input'),results=one('#results')
let entries,selected
function note(s){
  const p=document.createElement('p')
  p.textContent=s
  results.replaceChildren(p)
}
function show(){
  if(!entries) return
  results.replaceChildren()
  const raw=query.value.trim().toLowerCase()
  const words=raw.split(/\s+/)
  const list=raw?entries.filter(e=>words.every(w=>[e.title,e.type,e.body].join(' ').toLowerCase().includes(w))):entries.slice(0,5)
  if(!list.length) return note('没有匹配的内容，试试其他关键词。')
  for(const item of list) {
    const a=document.createElement('a'),type=document.createElement('span')
    type.textContent=item.type
    a.href=item.url
    a.append(type,item.title)
    a.onclick=()=>dialog.close()
    results.append(a)
  }
  selected=-1
  results.scrollTop=0
}
async function search(){
  toggleMenu(false)
  if(dialog.open)return
  dialog.showModal()
  query.value=''
  query.focus()
  if(!entries){
    note('索引加载中…')
    try{
      const r=await fetch('/search.json')
      if(!r.ok)throw Error('HTTP '+r.status)
      const index=await r.json()
      if(!Array.isArray(index)||!index.length)throw Error('Empty search index')
      entries=index
    }catch(error){
      console.error('[search]',error)
      note('索引加载失败，请关闭后再试。')
      return
    }
  }
  show()
}
one('.search-open').onclick=search
one('.close').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
query.oninput=show
query.onkeydown=e=>{
  const items=[...results.querySelectorAll('a')]
  if(!items.length) return
  if(e.key==='Enter'&&!e.isComposing) return items[Math.max(0,selected)].click()
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  selected=e.key==='ArrowDown'?(selected+1)%items.length:selected<=0?items.length-1:selected-1
  items.forEach((a,i)=>a.classList.toggle('active',i===selected))
  items[selected].scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k' || (!dialog.open&&e.key==='/'&&!e.ctrlKey&&!e.metaKey)){
    e.preventDefault()
    search()
  }
  if(e.key==='Escape'&&dialog.open&&!e.isComposing){
    e.preventDefault()
    dialog.close()
    return
  }
  if(e.key==='Escape'&&nav.classList.contains('open')){
    toggleMenu(false)
    menu.focus()
  }
})
