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

const sorts=[...document.querySelectorAll('button[data-sort]')]
const ranking=one('#ranking')
function arrange(index){
  const value=row=>row.dataset['n'+index]===''?null:Number(row.dataset['n'+index])
  const list=[...ranking.children].sort((a,b)=>(value(b)??-Infinity)-(value(a)??-Infinity))
  const high=value(list[0])
  const metric=sorts[index].dataset.sort
  const format=n=>n===null?'—':['completionRate','fiveSecondCompletionRate'].includes(metric)?(n*100).toFixed(2)+'%':['perK','perLike'].includes(metric)?n.toFixed(2):n.toLocaleString('en-US')
  for(const [i,row] of list.entries()){
    const n=value(row)
    row.querySelector('.place').textContent=i+1
    row.querySelector('b').textContent=format(n)
    row.querySelector('.track div').style.width=(high>0&&n>0?n*100/high:0)+'%'
  }
  ranking.replaceChildren(...list)
  sorts.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  const label=sorts[index].textContent
  const title=list[0].querySelector('strong').textContent
  const message=metric==='perK'?'每千次播放获得 '+format(high)+' 次收藏':metric==='perLike'?'每百次点赞对应 '+format(high)+' 次收藏':label+' '+format(high)
  one('#leader').textContent='《'+title+'》排第一，'+message+'。'
}
if(ranking){
  sorts.forEach((el,i)=>el.onclick=()=>arrange(i))
  arrange(0)
}
const sources=[...document.querySelectorAll('button[data-source]')]
function bySource(key){
  sources.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.source===key)))
  for(const row of document.querySelectorAll('.edition')){
    for(const cell of row.querySelectorAll('[data-col]'))cell.hidden=key!=='all'&&cell.dataset.col!==key
    row.hidden=!row.querySelector('[data-col]:not([hidden])')
  }
}
for(const control of sources) control.onclick=()=>bySource(control.dataset.source)
function showTarget(){
  const el=document.getElementById(location.hash.slice(1))
  if(!el)return
  if(el.matches('details'))el.open=true
  if(el.matches('.edition'))bySource('all')
  if(el.matches('.edition,details,.excerpt'))el.scrollIntoView({block:'start'})
}
window.addEventListener('hashchange',showTarget)
showTarget()
