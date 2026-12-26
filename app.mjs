import {table,validate} from './engine.mjs'
import {canonical,decode} from './report.mjs'
import {group,club,derby,melbourne,played,dates} from './samples.mjs'

const $=id=>document.getElementById(id)
const translations=['澳大利亚','加拿大','尼日利亚','爱尔兰']
const text={
  rules:['How to read it','计算规则'],schedule:['Schedule','赛程'],team:['Follow a team','关注球队'],places:['Top places','晋级名额'],
  edit:['Edit schedule','编辑赛程'],save:['↓ Report','↓ 下载报告'],create:['Set up a group','设置小组'],
  instructions:['One team per line with its starting points. In the second box list one match per line. A and B mean a win for the first or second side, D a draw and - an open match. Use commas. The first team is selected on import.','每行填写一队和起始积分。第二栏每行填写一场比赛。A 或 B 表示前队或后队胜，D 为平局，- 为未定，用英文逗号分隔。应用文本后默认关注首队。'],
  draft:['Unsaved draft. Calculations and downloads still use the applied schedule.','草稿尚未应用，计算与下载仍使用已应用的赛程。'],discard:['Replace draft with current schedule','用当前赛程替换草稿'],
  scores:['Team, points','队名, 积分'],matches:['First, second, result','前队, 后队, 赛果'],file:['Open input or report JSON','读取输入或报告 JSON'],use:['Use these rows','应用文本'],
  locks:['Lock results','锁定赛果'],reset:['Clear locks','清空锁定'],
  lockHelp:['Pivotal counts show how often changing only that match changes the verdict. Select a count to see an example.','关键场次计数表示只改变这场结果就能改变结论的其他赛果组合数。点击计数查看例子。'],
  minimum:['Fewest results needed','最少还需确定几场？'],
  minHelp:['Choose a verdict. The conditions below force it however the remaining games end. Test why each condition matters.','选择结论。只要满足以下条件，其余比赛无论怎样都不会改变该结论。可逐项查看反例。'],
  back:['Back to grid','返回矩阵'],replay:['Example table','示例积分榜'],show:['Every result in this example','展开本例的所有赛果'],
  note1:['A win earns 3 points, a draw 1 each and a loss 0. Safe means inside the cut even if every tie goes against you. Out means too many teams have strictly more points. Tiebreak means the cutoff passes through a points tie. Goal difference and competition rules may settle it.','胜得 3 分，平各得 1 分，负得 0 分。稳进表示同分时排最后也能晋级。出局表示积分严格领先的球队已占满名额。待决表示同分跨越晋级线，还需看净胜球或赛事规则。'],
  note2:['Each open fixture has three possible results. Counts describe combinations, not probabilities. Team order inside a tie is for display only. No scorelines, sanctions or future point adjustments are modelled.','每场开放比赛有三种赛果。计数是组合数量，不代表概率。同分时的显示顺序不代表最终排名。本工具不模拟具体比分、纪律处罚和未来扣分。'],
  note3:['The historical example uses July 2023 Group B points before the last round. The 2024 example replays the last 12 Australian men’s league fixtures. Same-day order is illustrative. The six-club and derby examples are fictional. Uploads stay in this tab. Export your work before leaving. Up to 12 teams and 30 matches are supported. Difficult schedules can exceed the search budget.','历史示例使用 2023 年 7 月 B 组末轮前积分，以及 2024 年澳超男足常规赛最后 12 场记录，同日顺序仅用于演示。六队和双队示例均为虚构。导入文件仅在本页面处理，离开前请下载报告。最多 12 队、30 场，复杂赛程可能超出搜索预算。'],
  history:['2024 · Reveal actual results','2024 · 逐场揭示实际赛果'],next:['Next result →','下一场 →'],league:['A-Leagues · Run-in','澳超 · 收官阶段'],
  source:['Australia · Group B match scenarios','澳大利亚队 B 组赛前分析']
}
let zh=false,data=canonical(group),preset=0,custom=null,report=null,worker,seq=0,readSeq=0
let dirty=false
let goal=0,axis=0,choice=[0,0],preview=null,error='',pending=false
const tr=(a,b)=>zh?b:a
const label=i=>tr(['Safe','Tiebreak','Out'][i],['稳进','待决','出局'][i])
const team=i=>zh&&preset===0?translations[i]:data.teams[i]
const count=n=>n.toLocaleString('en-US')
const code=['-','A','D','B']
const game=i=>data.games[i].map(team).join(' v ')
const result=(i,x)=>x===-1?tr('Open','未定'):x===1?tr('Draw','平局'):team(data.games[i][x===0?0:1])+tr(' win','胜')
const put=(id,v)=>{$(id).textContent=v}
function element(tag,value,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  if(value!==undefined)el.textContent=value
  return el
}
function button(value,action,cls=''){
  const el=element('button',value,cls)
  el.onclick=action
  return el
}
function options(id,arr,index){
  $(id).replaceChildren(...arr.map((name,i)=>new Option(name,String(i))))
  $(id).value=index
}
function controls(){
  const presets=[tr('2023 · Group B','2023 · B 组'),tr('Six clubs · 12 matches','六队 · 12 场'),tr('Derby · 30 matches','双队 · 30 场'),tr('My group','自定义小组'),tr('2024 · Melbourne City','2024 · 墨尔本城')]
  options('preset',presets,preset)
  $('preset').insertBefore($('preset').lastChild,$('preset').children[1])
  $('preset').querySelector('option[value="3"]').disabled=!custom
  $('preset').value=preset
  historyPanel()
  options('target',data.teams.map((_,i)=>team(i)),data.target)
  options('slots',data.teams.slice(1).map((_,i)=>i+1),data.slots-1)
  put('kicker',[tr('July 2023 / Group B','2023 年 7 月 / B 组'),tr('Club example / Fictional','俱乐部示例 / 虚构'),tr('Stress test / Fictional','压力测试 / 虚构'),tr('Custom group','自定义小组'),tr('Australia / April 2024','澳超 / 2024 年 4 月')][preset])
  put('headline',team(data.target)+' · '+tr('Top ','前 ')+data.slots+tr('',' 名'))
  const n=data.locks.filter(x=>x<0).length
  put('caption',tr(n+' open · '+count(3**n)+' combinations',n+' 场未定 · '+count(3**n)+' 种组合'))
  $('reset').disabled=n===data.locks.length
}
function historyPanel(){
  $('history').hidden=preset!==4
  if(preset!==4)return
  let k=data.locks.indexOf(-1)
  if(k<0)k=played.length
  const manual=data.locks.some((x,i)=>x!==(i<k?played[i]:-1))
  const steps=[tr('16 April · Before the run-in','4 月 16 日 · 收官前'),...played.map((x,i)=>'#'+(i+1)+' · '+dates[i]+' · '+game(i))]
  if(manual)steps.push(tr('Custom locks','手动锁定'))
  options('step',steps,manual?steps.length-1:k)
  if(manual)$('step').lastChild.disabled=true
  $('next').disabled=manual||k===played.length
  put('historic',(manual?tr('Manual changes active.','当前包含手动更改。'):k?game(k-1)+' · '+result(k-1,played[k-1]):tr('25 games played per team.','每队已赛 25 场。'))+
    tr(' Choosing a step replaces all locks.',' 切换进度会替换所有锁定。'))
}
function reveal(k){
  data.locks=played.map((x,i)=>i<k?x:-1)
  calculate()
}
$('step').onchange=e=>reveal(+e.target.value)
$('next').onclick=()=>reveal(+$('step').value+1)
function language(){
  document.documentElement.lang=zh?'zh-CN':'en'
  document.title=tr('Fixtureproof · Football permutations','Fixtureproof · 出线情景分析')
  put('lang',zh?'English':'简体中文')
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=tr(...text[e.dataset.t])
  controls()
  display()
}
function display(){
  $('download').disabled=!report
  for(const el of document.querySelectorAll('.valid'))el.hidden=!report
  $('message').className=error?'fail':''
  put('message',pending?tr('Checking all combinations…','正在核对所有组合…'):error==='limit'?tr('Search budget reached. No verdict. Lock a few games and try again.','搜索预算已用尽，暂无结论。请锁定几场后重试。'):error?tr('Calculation stopped. Check the schedule or reload.','计算中断。请检查赛程或刷新。'):'')
  $('figures').replaceChildren()
  fixtures()
  if(!report)return
  const {counts,stats}=report.analysis
  const numbers=element('div',undefined,'numbers'+(stats.free>12?' long':''))
  const meter=element('div',undefined,'meter')
  for(const [i,num] of counts.entries()){
    const tile=element('div',undefined,'n'+i)
    tile.append(element('small',label(i)),element('b',count(num)))
    numbers.append(tile)
    const segment=element('div',undefined,'c'+i)
    segment.style.width=100*num/3**stats.free+'%'
    meter.append(segment)
  }
  $('figures').append(numbers,meter,element('span',tr('Points only · counts, not odds','仅按积分 · 组合数不代表概率')))
  proofs()
  board()
}
function fixtures(){
  const list=$('fixtures'),top=list.scrollTop,focus=document.activeElement?.id
  list.replaceChildren()
  for(const [i,x] of data.locks.entries()){
    const box=element('div',undefined,'match')
    const name=element('label',(i+1)+'. '+game(i))
    const select=element('select')
    select.id=name.htmlFor='lock'+i
    for(let j=-1;j<=2;j++)select.add(new Option(result(i,j),j))
    select.value=x
    select.onchange=()=>{data.locks[i]=+select.value;calculate()}
    box.append(name,select)
    const swing=report?.analysis.swings[i]
    if(swing){
      const row=element('div',undefined,'swing'),n=3**(report.analysis.stats.free-1)
      const track=element('div',undefined,'track')
      const fill=element('div')
      fill.style.width=100*swing.count/n+'%'
      track.append(fill)
      const link=button(tr('Pivotal ','关键 ')+count(swing.count)+' / '+count(n),()=>{
        axis=i;preview=null;choice=null;board();showBoard()
      })
      link.id='swing'+i
      link.ariaLabel=game(i)+' · '+link.textContent
      link.disabled=!swing.count
      row.append(track,link)
      box.append(row)
    }
    list.append(box)
  }
  if(!data.games.length)list.append(element('p',tr('No games left.','没有剩余比赛。')))
  list.scrollTop=top
  if(focus&&list.contains($(focus)))$(focus).focus({preventScroll:true})
}
function showBoard(){
  $('mapTitle').tabIndex=-1
  $('mapTitle').focus({preventScroll:true})
  $('board').scrollIntoView({block:'nearest'})
}
function proofs(){
  const list=report.analysis.proofs
  $('goals').replaceChildren(...list.map((p,i)=>{
    const b=button(label(i),()=>{goal=i;preview=null;board();proofs();$('goal'+i).focus({preventScroll:true})},'c'+i)
    b.id='goal'+i
    b.disabled=!p
    b.setAttribute('aria-pressed',String(goal===i))
    return b
  }))
  const p=list[goal],container=$('proof')
  container.replaceChildren()
  const total=p.pins.length
  container.append(element('p',total?tr('Minimum extra locks: ','最少新增锁定 ')+total+' · '+tr('one solution','其中一套条件'):tr('Already forced by the current table and locks.','当前积分与已锁定赛果已确定此结论。')))
  for(const [j,[i,x]] of p.pins.entries()){
    const row=element('div',undefined,'space')
    const b=button(tr('Test without','反例'),()=>{
      preview={line:p.breaks[j],goal,drop:i,x,restored:false}
      board();showBoard()
    })
    b.ariaLabel=tr('Release match ','解除第 ')+(i+1)+tr('',' 场')
    row.append(element('span',(i+1)+'. '+game(i)+' → '+result(i,x)),b)
    container.append(row)
  }
  const show=button(tr('View one completion','预览完整赛果'),()=>{preview={line:p.example,goal};board();showBoard()})
  show.id='example'
  show.style.marginTop='12px'
  container.append(show)
  if(total){
    const apply=button(tr('Apply these locks','应用上述锁定'),()=>{
      for(const [i,x] of p.pins)data.locks[i]=x
      calculate()
    },'primary')
    apply.id='apply'
    container.append(apply)
  }
}
function topOther(except){
  let best=-1
  report.analysis.swings.forEach((s,i)=>{
    if(s&&i!==except&&(best<0||s.count>report.analysis.swings[best].count))best=i
  })
  return best
}
function board(){
  const grid=$('grid')
  grid.replaceChildren()
  $('back').hidden=!preview
  if(preview){
    const {line,goal,drop,x,restored}=preview
    const neg=drop!==undefined
    put('mapTitle',neg?tr('Test match ','检验第 ')+(drop+1)+tr('',' 场'):tr('One completion','一组完整赛果'))
    put('explain',neg?
      tr('Toggle one result with every other match held fixed.','保持其他比赛不变，切换这一场的结果。')+' '+(restored?label(table(data,line).category)+' → '+label(goal):label(goal)+' → '+label(table(data,line).category)):
      tr('One example satisfying the minimum conditions. Current locks are unchanged.','满足最少条件的一组例子。当前锁定未改变。'))
    const shown=line.slice()
    if(neg){
      if(restored)shown[drop]=x
      grid.className='compare'
      const swap=button(restored?tr('Show counterexample','查看反例'):tr('Restore this result','恢复此赛果'),()=>{
        preview.restored=!preview.restored
        board()
        $('swap').focus({preventScroll:true})
      })
      swap.id='swap'
      grid.append(element('strong',game(drop)+' · '+result(drop,shown[drop])),swap)
    }
    $('full').open=true
    replay(shown)
    return
  }
  const {swings,stats}=report.analysis
  const n=stats.free
  $('full').open=false
  if(!n){
    put('mapTitle',tr('Final table','最终积分榜'))
    put('explain',tr('All results are fixed.','全部结果已确定。'))
    replay(data.locks)
    return
  }
  const a=axis,b=topOther(a)
  const base=swings[a].witness??data.locks.map(x=>Math.max(x,0))
  if(!choice)choice=[0,b<0?0:base[b]]
  put('mapTitle',n>2?tr('One slice of the schedule','一组局部情景'):tr('Every combination','全部组合'))
  const other=n>2?tr(' The other open results are held fixed in this example.',' 本例固定了其余未定赛果。'):''
  put('explain',tr('Select a cell to replay it without changing your locks.','点选格子预览，不改变已锁定赛果。')+other)
  grid.className=b<0?'one':''
  if(b>=0)grid.append(element('div',tr('Match ','场次 ')+(b+1)+' ↓ / '+(a+1)+' →','axis cross'))
  for(let x=0;x<3;x++)grid.append(element('div',result(a,x),'axis'))
  const cells=[]
  for(let y=0;y<(b>=0?3:1);y++){
    if(b>=0)grid.append(element('div',result(b,y),'axis'))
    for(let x=0;x<3;x++){
      const row=base.slice()
      row[a]=x
      if(b>=0)row[b]=y
      const verdict=table(data,row).category
      const cell=button(label(verdict),()=>{
        choice=[x,y]
        for(const c of cells)c.setAttribute('aria-pressed',String(c===cell))
        replay(row)
      },'c'+verdict)
      cell.ariaLabel=game(a)+' '+result(a,x)+(b>=0?' · '+game(b)+' '+result(b,y):'')+' · '+label(verdict)
      cell.id='cell'+y+x
      cell.setAttribute('aria-pressed',String(choice[0]===x&&choice[1]===y))
      cell.onkeydown=e=>{
        const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:3,ArrowUp:-3}[e.key]
        if(!step)return
        e.preventDefault()
        const dest=cells[3*y+x+step]
        if(dest){dest.focus();dest.click()}
      }
      cells.push(cell)
      grid.append(cell)
      if(choice[0]===x&&choice[1]===y)replay(row)
    }
  }
}
function replay(line){
  const {points,best,worst,category}=table(data,line)
  const span=best===worst?best:best+'–'+worst
  put('verdict',label(category))
  $('verdict').className='c'+category
  put('reason',team(data.target)+' · '+points[data.target]+tr(' points · rank ',' 分 · 名次 ')+span+
    (category===1?tr(' · check tiebreak rules',' · 请查同分规则'):''))
  const t=element('table')
  const head=t.createTHead().insertRow()
  for(const name of [tr('Team','球队'),tr('Start','起始'),tr('Added','新增'),tr('Points','积分')]){
    const h=element('th',name);h.scope='col';head.append(h)
  }
  const body=t.createTBody()
  for(const i of points.map((_,i)=>i).sort((a,b)=>points[b]-points[a])){
    const row=body.insertRow()
    if(i===data.target)row.className='focus'
    const name=element('th',team(i));name.scope='row';row.append(name)
    for(const n of [data.points[i],points[i]-data.points[i],points[i]])row.insertCell().textContent=n
  }
  $('points').replaceChildren(t)
  $('lines').replaceChildren(...line.map((x,i)=>element('li',game(i)+' → '+result(i,x)+(data.locks[i]!==-1?tr(' · locked',' · 已锁定'):''))))
}
function calculate(){
  readSeq++
  if(preset===3)custom=canonical(data)
  editor(dirty&&!$('editor').hidden)
  const job=++seq
  worker?.terminate()
  report=null;error='';pending=true;preview=null;choice=null
  controls()
  display()
  const done=message=>{
    if(job!==seq)return
    worker?.terminate()
    pending=false
    error=message.error||''
    report=message.report
    if(report){
      goal=report.analysis.counts.findIndex(x=>x>0)
      axis=topOther(-1)
    }
    display()
  }
  try{
    worker=new Worker('./worker.mjs',{type:'module'})
    worker.onmessage=e=>done(e.data)
    worker.onerror=()=>done({error:'solver'})
    worker.postMessage(data)
  }catch{done({error:'solver'})}
}
function editor(on){
  $('editor').hidden=!on
  $('edit').setAttribute('aria-expanded',String(on))
  $('invalid').hidden=true
  $('draft').hidden=!dirty
  if(on&&!dirty){
    $('scores').value=data.teams.map((v,i)=>v+', '+data.points[i]).join('\n')
    $('matches').value=data.games.map(([a,b],i)=>[data.teams[a],data.teams[b],code[data.locks[i]+1]].join(', ')).join('\n')
  }
}
function parse(){
  const teams=[],points=[],games=[],locks=[]
  const rows=id=>$(id).value.trim().split(/\r?\n/).map(s=>s.split(',').map(t=>t.trim()))
  for(const [i,row] of rows('scores').entries()){
    if(row.length!==2||!/^\d{1,5}$/.test(row[1]))throw Error('points '+(i+1))
    teams.push(row[0]);points.push(Number(row[1]))
  }
  if($('matches').value.trim())for(const [i,row] of rows('matches').entries()){
    const [a,b,x='-']=row
    if(row.length>3||!code.includes(x))throw Error('game '+(i+1))
    games.push([teams.indexOf(a),teams.indexOf(b)])
    locks.push(code.indexOf(x)-1)
  }
  const d={teams,points,games,locks,target:0,slots:Math.min(data.slots,teams.length-1)}
  validate(d)
  return d
}
function warn(e){
  $('invalid').hidden=false
  const [key,row]=e.message.split(' ')
  const detail={
    teams:tr('Use 2–12 teams.','请填写 2 至 12 支球队。'),duplicate:tr('Team names must be unique.','球队名称不能重复。'),
    points:tr('Use whole points from 0 to 10000.','起始积分应为 0 至 10000 的整数。'),
    name:tr('Use 1–30 characters, starting with a letter or digit. Avoid repeated spaces.','队名须以字母、汉字或数字开头，限 30 字符，避免连续空格。'),
    game:tr('Check both team names and the result.','请核对两队名称与赛果。'),games:tr('Use up to 30 fixtures.','最多 30 场。'),
    size:tr('JSON must fit in 100 KB.','JSON 大小上限为 100 KB。')
  }[key]??tr('Check the input format.','请检查输入格式。')
  put('invalid',(Number.isInteger(+row)?tr('Row ','第 ')+row+tr(' · ',' 行 · '):'')+detail+tr(' Previous analysis unchanged.',' 之前的分析未改变。'))
}
$('lang').onclick=()=>{zh=!zh;language()}
$('back').onclick=()=>{preview=null;board()}
$('preset').onchange=e=>{preset=+e.target.value;data=canonical([group,club,derby,custom,melbourne][preset]);calculate()}
$('slots').onchange=e=>{data.slots=+e.target.value+1;calculate()}
$('target').onchange=e=>{data.target=+e.target.value;calculate()}
$('reset').onclick=()=>{data.locks.fill(-1);calculate()}
$('edit').onclick=()=>{readSeq++;editor($('editor').hidden)}
$('use').onclick=()=>{
  readSeq++
  try{data=parse();dirty=false;preset=3;calculate()}catch(e){warn(e)}
}
$('discard').onclick=()=>{readSeq++;dirty=false;editor(true)}
for(const id of ['scores','matches'])$(id).oninput=()=>{
  readSeq++;dirty=true;$('draft').hidden=false
}
$('file').onchange=async e=>{
  const file=e.target.files[0],job=++readSeq
  if(!file)return
  $('file').value=''
  try{
    if(file.size>100000)throw Error('size')
    const text=await file.text()
    if(job!==readSeq)return
    data=decode(text);preset=3;editor(false);calculate()
  }catch(e){if(job===readSeq)warn(e)}
}
$('download').onclick=()=>{
  const link=element('a')
  link.download='fixtureproof.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
language()
calculate()
