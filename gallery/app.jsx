import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChevronDown, CircleCheck,
  CircleDashed, ClipboardCheck, Copy, Eraser, FileText, Globe2, Heart, Images, Layers, ListChecks, MapPin,
  Maximize2, Minimize2, Minus, Monitor, Moon, MountainSnow, Pause, Play, Plus, RotateCcw, Search, Settings2,
  Sun, Trash2, UsersRound, Clapperboard, Box, CalendarCheck, TextCursor, X, Clock3
} from 'lucide-react';
import {LabMark, Mark, styles} from './marks.tsx';
import {guides} from './guide.jsx';

const themes = JSON.parse(document.getElementById('styles').textContent);
const [sheet, panorama, pine] = JSON.parse(document.getElementById('images').textContent).map(s=>s.startsWith('./')?s:'data:image/png;base64,'+s);
document.getElementById('images').remove();
const presets=['apple','linear','notion','vercel','material','professional'];
const cases=[
  ['company','企业官网','Company website',Globe2,3,Company],
  ['landing','产品介绍页','Product landing',Box,0,Landing],
  ['product','用户端产品','Booking product',CalendarCheck,4,Booking],
  ['tool','单次小工具','Single task',TextCursor,0,Tool],
  ['creative','创作工作台','Creative studio',Clapperboard,5,Creative],
  ['batch','批处理工作台','Batch review',ListChecks,1,Batch],
  ['library','资源浏览','Media library',Images,0,Library],
  ['document','文档内容','Document',BookOpen,2,DocumentView],
  ['admin','管理后台','Administration',ClipboardCheck,1,Admin],
  ['monitor','监控看板','Monitoring',Activity,3,MonitorView],
  ...guides
];
const Labels=createContext(false);
function useText(){const en=useContext(Labels);return (zh,english)=>en?english:zh}
const photos=[
  ['松间宅','House in the pines'],['弧光台灯','Halo lamp'],['黑沙滩','Black sand'],['林中漫步','Forest trail'],
  ['雪山营地','Snow camp'],['日落航行','Sunset sail'],['山间小屋','Alpine cabin']
];
const order=[6,2,3,4,5,0,1];

function Art({n,cls='',style}) {
  const t=useText();
  return <div role="img" aria-label={t(...photos[n])} className={'art '+cls} style={style}>
    {n===6||n===0?<img alt="" draggable="false" src={n===0?pine:panorama}/>:
      <img className="sheet" alt="" draggable="false" src={sheet} style={{
        left:(n%2===0?'0%':'-100%'),top:(-Math.floor(n/2)*100)+'%',
        objectPosition:(n%2===0?'25%':'75%')+' '+['16.667%','50%','83.333%'][Math.floor(n/2)],
        transformOrigin:(n%2===0?'25%':'75%')+' '+['16.667%','50%','83.333%'][Math.floor(n/2)]
      }}/>}
  </div>
}
function Button({kind='',children,...props}){
  return <button className="fs-button" data-kind={kind} {...props}>{children}</button>
}
function Seg({list,value,change}){
  return <div className="seg">{list.map((name,i)=><button key={i} aria-pressed={i===value} onClick={()=>change(i)}>{name}</button>)}</div>
}
function Modal({title,exit,children}) {
  const t=useText(), el=useRef(null);
  useEffect(()=>{const d=el.current; d.showModal();return ()=>d.close()},[]);
  return <dialog ref={el} aria-label={title} className="fs-dialog" onCancel={exit} onClick={e=>{if(e.target===el.current)exit()}}>
    <div onClick={e=>e.stopPropagation()}>
      <div className="between"><h2 className="fs-heading">{title}</h2><Button kind="quiet" onClick={exit} aria-label={t('关闭','Close')}><X/></Button></div>
      {children}
    </div>
  </dialog>
}
function Stepper({value,change,min=1,max=6}){
  const t=useText();
  return <div className="stepper"><Button disabled={value<=min} onClick={()=>change(value-1)} aria-label={t('减少','Decrease')}><Minus/></Button>
    <b>{value}</b><Button disabled={value>=max} onClick={()=>change(value+1)} aria-label={t('增加','Increase')}><Plus/></Button></div>
}
function Fold(){return <svg viewBox="0 0 46 36" width="42" height="33" aria-hidden><path fill="currentColor" d="M1 34V12L17 2v22zm13 0V16L30 6v18zm13 0V19l16-10v15z"/></svg>}

function Company(){
  const t=useText(),[next,set]=useState(0),[info,open]=useState(0);
  const projects=[
    [0,t('松间宅','Pine House'),t('长野，日本','Nagano, Japan'),'2026'],
    [2,t('潮间美术馆','Tidal Gallery'),t('维克，冰岛','Vík, Iceland'),'2025'],
    [3,t('林下步道','Forest Walk'),t('南投，中国台湾','Nantou, Taiwan'),'2024']
  ];
  const [photo,title,place,date]=projects[next];
  return <main className="company-case">
    <header className="between">
      <strong className="word"><Fold/>{t('折山建筑','FOLD Atelier')}</strong>
      <div className="row topnav"><Button kind="quiet" onClick={()=>open(1)}>{t('作品索引','Projects')}</Button>
        <Button kind="quiet" onClick={()=>open(2)}>{t('事务所','Studio')}</Button>
        <Button onClick={()=>open(3)}>{t('联系','Contact')}<ArrowUpRight/></Button></div>
    </header>
    <section className="architecture">
      <Art n={photo}/>
      <div className="photo-text">
        <div className="place">{place}　/　{date}</div>
        <div className="between"><h1>{title}</h1>
          <div className="row slide-tools"><span>0{next+1}　/　03</span>
            <button onClick={()=>set((next+2)%3)} aria-label={t('上一项目','Previous project')}><ArrowLeft/></button>
            <button onClick={()=>set((next+1)%3)} aria-label={t('下一项目','Next project')}><ArrowRight/></button>
          </div></div>
      </div>
    </section>
    <footer className="between"><b>FOLD ARCHITECTS</b><span>{t('建筑设计　室内　景观','Architecture　 Interiors　 Landscape')}</span></footer>
    {info>0&&<Modal title={[null,t('代表作品','Selected works'),t('折山建筑事务所','FOLD Atelier'),t('项目咨询','Project enquiries')][info]} exit={()=>open(0)}>
      {info===1?projects.map(([n,label,place],i)=><button key={n} className="project-pick" onClick={()=>{set(i);open(0)}}><Art n={n}/>{label}<small>{place}</small></button>):
        info===2?<p>{t('我们是一支在杭州工作的建筑与室内设计团队。从场地的光照、风向与步行路径出发，设计住宅、公共文化空间与城市景观。','We are a Hangzhou-based architecture and interior practice. Our homes and public spaces start with the light, wind and paths through each site.')}</p>:
        <p>{t('告诉我们项目所在地、用途和预计时间。','Tell us your site, program and schedule.')}<br/>studio@fold.example</p>}
    </Modal>}
  </main>
}
function Landing(){
  const t=useText(),[open,show]=useState(false);
  return <main className="lamp-case">
    <header className="between"><strong className="lamp-logo">forma<span>.</span></strong><span className="fs-muted">{t('灯具系列　／　桌灯','Lighting　/　Table lamps')}</span></header>
    <section className="lamp-hero">
      <div>
        <small>HALO 01</small><h1>{t('一盏灯的','A gentler ')}<br/>{t('温柔半径','circle of light')}</h1>
        <p>{t('拉丝铝的弧面将暖光收在桌边。转动底座，从夜读的明亮调至入睡前的微光。','A brushed aluminium dome gathers warm light at your desk. Turn the base to fade from reading light to a soft glow.')}</p>
        <Button kind="primary" onClick={()=>show(true)}>{t('查看规格','Specifications')}<ArrowRight/></Button>
      </div>
      <Art n={1}/>
    </section>
    <footer>{[['2700 K',t('暖白光','Warm white')],['4.5 W',t('额定功率','Power')],['310 mm',t('灯体高度','Height')]].map(([n,l])=><span key={l}><b>{n}</b>{l}</span>)}</footer>
    {open&&<Modal title={t('HALO 01 产品规格','HALO 01 specifications')} exit={()=>show(false)}>
      <p>{t('灯罩直径 220 mm，高度 310 mm。拉丝铝合金灯体，旋钮无级调光。','220 mm wide, 310 mm high. Brushed aluminium body with a continuous rotary dimmer.')}</p>
      <p>LED · 2700 K · 4.5 W · USB-C</p>
    </Modal>}
  </main>
}
function Booking(){
  const t=useText(),[slot,set]=useState(1),[count,change]=useState(2),[done,show]=useState(false);
  const dates=t(['周五 18 日','周六 19 日','周日 20 日'],['Fri 18','Sat 19','Sun 20']);
  return <main className="booking-case">
    <header className="between"><strong className="word"><MountainSnow/>{t('漫游日','Wayfare')}</strong><span className="fs-muted">{t('海上体验　 / 　选择场次','At sea　 / 　Choose a trip')}</span></header>
    <div className="book-body">
      <section><Art n={5}/><h1 className="fs-title">{t('沿海岬出发，追一场日落','Sunset sail around the cape')}</h1>
        <div className="row fs-muted"><MapPin/>{t('东岸码头','East Marina')}<Clock3/>{t('2 小时','2 hours')}<UsersRound/>{t('最多 6 人','6 guests max')}</div></section>
      <aside className="fs-panel">
        <h2 className="fs-heading">{t('选择出海日期','Choose a date')}</h2>
        <div className="row"><CalendarDays/>{t('2026 年 9 月','September 2026')}</div>
        <Seg list={dates} value={slot} change={set}/>
        <div className="between"><span>{t('时间','Departure')}</span><b>16:30 – 18:30</b></div>
        <div className="between">{t('出行人数','Guests')}<Stepper value={count} change={change}/></div>
        <div className="between total"><span>¥ 380 × {count}</span><strong>¥ {(count*380).toLocaleString('en-US')}</strong></div>
        <Button kind="primary" onClick={()=>show(true)}>{t('核对行程','Review trip')}<ArrowRight/></Button>
      </aside>
    </div>
    {done&&<Modal title={t('行程预览','Trip preview')} exit={()=>show(false)}>
      <p>{dates[slot]}　16:30 – 18:30</p><p>{count}{t(' 人，东岸码头集合',' guests, East Marina')}　¥ {380*count}</p>
      <p className="fs-muted">{t('体验样例，此处不会提交预约或扣款。','Demo only. No reservation or payment is made.')}</p>
    </Modal>}
  </main>
}
function Tool(){
  const t=useText(),[value,set]=useState(''),[compact,mode]=useState(0),[result,done]=useState('');
  const sample=t('  夏天去山里住了三天。  \n\n\n 清晨，在松林里散步。   ','  Three days in the hills.  \n\n\n  A morning walk through the pines.   ');
  const output=value.trim().split(/\r?\n/).map(s=>s.trim().replace(/[ \t]+/g,' ')).filter(Boolean).join(compact?' ':'\n');
  async function run(){
    if(!value)set(sample);
    else {
      try{await navigator.clipboard.writeText(output);done(t('已复制结果','Copied'))}
      catch{done(t('请从下方手动复制','Copy below'))}
    }
  }
  return <main className="tool-case">
    <div className="tool-mark"><Eraser/></div><h1 className="fs-title">{t('文本整理','Clean up text')}</h1>
    <p className="fs-muted">{t('去掉多余空格和空行，在本机处理。','Remove extra spaces and blank lines locally.')}</p>
    <section className="fs-panel">
      <div className="between"><Seg list={t(['保留分行','合并成一行'],['Keep lines','One line'])} value={compact} change={x=>{mode(x);done('')}}/>
        <Button kind="quiet" disabled={!value} aria-label={t('清空','Clear')} onClick={()=>{set('');done('')}}><Trash2/></Button></div>
      <textarea className="fs-field" rows={5} aria-label={t('输入文本','Input text')} value={value} onChange={e=>{set(e.target.value);done('')}} placeholder={t('在这里粘贴一段文字…','Paste text here…')}/>
      {value&&<output>{output}</output>}
      <footer className="between"><span className="fs-caption">{result|| (value.length+' → '+output.length+t(' 个字符',' characters'))}</span>
        <Button disabled={!!value&&!output} kind="primary" onClick={run}>{value?<Copy/>:<FileText/>}{value?t('复制结果','Copy output'):t('试用示例','Try sample')}</Button></footer>
    </section>
  </main>
}
function Creative(){
  const t=useText(),[pos,seek]=useState(8),[play,toggle]=useState(false),[settings,adjust]=useState({}),[info,show]=useState(false);
  const shots=[3,6,2,5,4],active=Math.floor(pos/5)%shots.length,params=settings[active]??[100,100,100];
  useEffect(()=>{if(!play)return; const id=setInterval(()=>seek(p=>(p+1)%25),1000);return ()=>clearInterval(id)},[play]);
  const timestamp='00:'+String(pos).padStart(2,'0');
  return <main className="creative-case">
    <header className="between"><div className="row"><Clapperboard/><strong>{t('山海之间','Between peaks')}</strong><span className="fs-caption">1920 × 1080</span></div>
      <Button kind="primary" onClick={()=>show(true)}><Settings2/>{t('输出设置','Output')}</Button></header>
    <div className="edit-body">
      <section className="stage-photo"><Art n={shots[active]} style={{filter:'brightness('+params[0]+'%) contrast('+params[1]+'%) saturate('+params[2]+'%)'}}/></section>
      <aside>
        <div className="between"><h1 className="fs-heading">{t('画面调节','Color')}</h1><Button kind="quiet" aria-label={t('还原','Reset')} onClick={()=>adjust({...settings,[active]:undefined})}><RotateCcw/></Button></div>
        <div className="fs-muted">{t('片段','Clip')} 0{active+1}　{t(...photos[shots[active]])}</div>
        {t(['亮度','对比度','饱和度'],['Brightness','Contrast','Saturation']).map((s,i)=><label key={i}><span className="between">{s}<b>{params[i]}%</b></span>
          <input aria-label={s} type="range" min="40" max="160" value={params[i]} onChange={e=>adjust({...settings,[active]:params.map((p,j)=>j===i?+e.target.value:p)})}/></label>)}
      </aside>
    </div>
    <footer>
      <div className="row playback"><Button kind="quiet" onClick={()=>toggle(!play)} aria-label={play?t('暂停','Pause'):t('播放','Play')}>{play?<Pause/>:<Play/>}</Button>
        <span>{timestamp} / 00:25</span><input type="range" aria-label={t('播放位置','Playhead')} value={pos} onChange={e=>seek(+e.target.value)} min="0" max="24"/></div>
      <div className="film">{shots.map((n,i)=><button aria-label={t(...photos[n])} aria-pressed={i===active} key={n} onClick={()=>seek(i*5)}><Art n={n}/><span>0{i+1}</span></button>)}<i style={{left:pos/25*100+'%'}}/></div>
    </footer>
    {info&&<Modal title={t('输出设置','Output')} exit={()=>show(false)}><p>Full HD　1920 × 1080　/　24 fps</p><p>{t('5 个片段，全长 25 秒。样例仅用于预览。','5 clips, 25 seconds. Preview only.')}</p></Modal>}
  </main>
}


const initialSizes=[420,638,328,710,475,356,258];
function Batch(){
  const t=useText(),[filter,set]=useState(0),[items,save]=useState(initialSizes),[pick,select]=useState(1),[quality,edit]=useState(80);
  const current=items[pick],total=items.filter(k=>k>500).length;
  function apply(){
    const changed=items.map((k,i)=>i===pick?Math.round(initialSizes[i]*quality/80):k);
    save(changed);
    if(filter&&changed[pick]<=500){
      const next=changed.findIndex(k=>k>500);
      if(next<0)set(0);else{select(next);edit(Math.round(changed[next]*80/initialSizes[next]))}
    }
  }
  return <main className="batch-case">
    <header className="between"><div><h1 className="fs-title">{t('交付前检查','Delivery review')}</h1>
      <p className="fs-muted">{t('秋季画册　/　每张不超过 500 KB','Autumn issue　/　500 KB per file')}</p></div>
      <Button onClick={()=>{save(initialSizes);set(0);select(1);edit(80)}}><RotateCcw/>{t('重置','Reset')}</Button></header>
    <div className="batch-body">
      <section>
        <Seg list={[t('全部','All')+' 7',t('超限','Oversize')+' '+total]} value={filter} change={v=>{
          if(v && total && current<=500){const next=items.findIndex(s=>s>500);select(next);edit(Math.round(items[next]*80/initialSizes[next]))}
          if(total||!v)set(v)
        }}/>
        {order.map((n,i)=>filter&&items[i]<=500?null:<button className="review-item" key={i} aria-pressed={pick===i} onClick={()=>{select(i);edit(Math.round(items[i]*80/initialSizes[i]))}}>
          <Art n={n}/><span>{t(...photos[n])}.jpg</span><span className="fs-number">{items[i]} KB</span>
          <span className="fs-state" data-state={items[i]>500?'warning':'success'}>{items[i]>500?t('超限','Review'):t('合格','Ready')}</span>
        </button>)}
      </section>
      <aside className="fs-panel">
        <Art n={order[pick]}/><div className="between"><b>{t(...photos[order[pick]])}</b><span className="fs-caption">{current} KB</span></div>
        <label><span className="between">{t('图像质量','Quality')}<b>{quality}%</b></span>
        <input type="range" aria-label={t('图像质量','Quality')} min="15" max="95" value={quality} onChange={e=>edit(+e.target.value)}/></label>
        <small className="fs-muted">{t('模拟结果','Simulated size')}　{Math.round(initialSizes[pick]*quality/80)} KB</small>
        <Button kind="primary" onClick={apply}>{t('应用到当前图','Apply to this image')}</Button>
      </aside>
    </div>
  </main>
}
function Library(){
  const t=useText(),[filter,set]=useState(0),[picked,open]=useState(-1),[liked,fav]=useState([2,5]),[query,search]=useState('');
  const visible=order.filter(n=>(!filter||liked.includes(n))&&photos[n].some(s=>s.toLowerCase().includes(query.toLowerCase())));
  return <main className="library-case">
    <header className="between"><h1 className="fs-title">{t('旅行图库','Photo collection')}</h1>
      <label className="search"><Search/><input className="fs-field" aria-label={t('搜索图片','Search photos')} placeholder={t('搜索图片','Search photos')} value={query} onChange={e=>search(e.target.value)}/></label></header>
    <div className="between"><Seg list={t(['全部照片','收藏'],['All photos','Favorites'])} value={filter} change={set}/><span className="fs-caption">{visible.length}{t(' 个项目',' items')}</span></div>
    <div className="media-grid">
      {visible.map(n=><div key={n} className="media-item">
        <button onClick={()=>open(n)}><Art n={n}/><span>{t(...photos[n])}</span></button>
        <button className="fav" aria-label={t('收藏','Favorite')+' '+t(...photos[n])} aria-pressed={liked.includes(n)} onClick={()=>fav(liked.includes(n)?liked.filter(x=>x!==n):[...liked,n])}>
          <Heart fill={liked.includes(n)?'currentColor':'none'}/></button>
      </div>)}
    </div>
    {!visible.length&&<p>{t('没有符合条件的照片。','No matching photos.')}</p>}
    {picked>=0&&<Modal title={t(...photos[picked])} exit={()=>open(-1)}><Art n={picked}/></Modal>}
  </main>
}
function DocumentView(){
  const t=useText(),[at,set]=useState(0);
  const sections=[
    [4,t('黎明前的山峰','Before first light'),t('凌晨四点半，帐篷外的石头上结着一层薄霜。天边还没有颜色，雪线却已经从阴影里慢慢浮出来。','At half past four a thin frost covered the rocks outside our tent. The sky was still colourless, yet the snow line was already emerging from shadow.'),t('我们把相机放得很低，让前景保留一点石头的纹理。太阳越过山脊之前，第一束粉色的光只停留了两分钟。','We set the camera low enough to keep a little texture in the rocks. The first pink light held for two minutes before the sun cleared the ridge.')],
    [3,t('沿松林下行','Through the pines'),t('离开山脊，薄雾跟着我们进了树林。鞋底的碎石声消失了，四周只剩水滴落在苔藓上的声音。','Mist followed us from the ridge into the woods. The crunch of gravel gave way to the sound of water dripping onto moss.'),t('我等同伴走进光里，才按下快门。那件红外套，让一整片绿色有了可以丈量的尺度。','I waited until my companion stepped into the light. A red jacket gave scale to an expanse of green.')],
    [5,t('最后一班船','The last sailing'),t('到达码头时，还有一艘小船停在远处。海风推开了一层层橘色的光。','One small boat lay in the distance when we reached the pier. The sea breeze scattered the orange light.'),t('我们收起相机，看着它从两座岛之间的空隙慢慢驶过去。','We put the camera away and watched it sail slowly between the islands.')]
  ];
  const [image,name,p1,p2]=sections[at];
  return <main className="doc-case">
    <aside><div className="row fs-caption"><BookOpen/>{t('本篇目录','Contents')}</div>{sections.map(([,n],i)=><button key={i} onClick={()=>set(i)} aria-pressed={at===i}>{n}</button>)}</aside>
    <article>
      <p className="fs-caption">{t('野外手记　 / 　北境摄影','Field notes　 / 　Northern light')}</p>
      <h1>{name}</h1><p>{p1}</p><Art n={image}/><p>{p2}</p>
      <Button kind="quiet" onClick={()=>set((at+1)%3)}>{sections[(at+1)%3][1]}<ArrowRight/></Button>
    </article>
  </main>
}
const amounts=[428,159,230,89,286,748,490,199],states=[0,0,0,1,2,1,0,1];
function Admin(){
  const t=useText(),[status,update]=useState(states),[q,search]=useState(''),[tab,set]=useState(0),[picked,open]=useState(-1);
  const cols=t(['待审核','已通过','已驳回'],['Pending','Approved','Declined']);
  const id=n=>'RF-026'+(82-n), names=t(['陈曦','林蓉','王雨','韩星','蒋安','苏杭','李辰','张扬'],['Chen Xi','Lin Rong','Wang Yu','Han Xing','Jiang An','Su Hang','Li Chen','Zhang Yang']);
  const reasons=t(['商品破损','重复下单','尺码不合适'],['Damaged item','Duplicate order','Wrong size']);
  const visible=amounts.map((_,i)=>i).filter(i=>(!tab||status[i]===tab-1)&&(names[i]+id(i)).toLowerCase().includes(q.toLowerCase()));
  function review(s){update(status.map((v,i)=>i===picked?s:v));open(-1)}
  return <main className="admin-case">
    <aside>
      <strong className="word"><Layers/>{t('松果商店','Pine Store')}</strong>
      <span className="fs-caption">{t('售后服务','After-sales')}</span>
      {[t('退款申请','All refunds'),...cols].map((c,i)=><button key={c} onClick={()=>set(i)} aria-pressed={tab===i}>
        {[<FileText/>,<CircleDashed/>,<CircleCheck/>,<X/>][i]}{c}<small>{i?status.filter(s=>s===i-1).length:8}</small></button>)}
    </aside>
    <section>
      <div className="between"><h1 className="fs-title">{t('退款审核','Refund review')}</h1>
        <label className="search"><Search/><input className="fs-field" aria-label={t('查询退款','Search refunds')} placeholder={t('单号或申请人','Order or name')} value={q} onChange={e=>search(e.target.value)}/></label>
      </div>
      <table className="fs-table">
        <thead><tr>{t(['退款单号','申请人','退款原因','金额','状态','操作'],['Refund ID','Customer','Reason','Amount','Status','Action']).map(n=><th key={n}>{n}</th>)}</tr></thead>
        <tbody>{visible.map(i=><tr key={i}><td>{id(i)}</td><td>{names[i]}</td><td>{reasons[i%3]}</td>
          <td>¥{amounts[i]}</td><td><span className="fs-state" data-state={['warning','success','error'][status[i]]}>{cols[status[i]]}</span></td>
          <td><button className="link" onClick={()=>open(i)}>{status[i]?t('详情','View'):t('审核','Review')}</button></td></tr>)}</tbody>
      </table>
      <p className="fs-caption">{visible.length}{t(' 条申请　·　模拟数据',' requests　·　Sample data')}</p>
    </section>
    {picked>=0&&<Modal title={id(picked)} exit={()=>open(-1)}>
      <p>{names[picked]}　{reasons[picked%3]}　¥{amounts[picked]}</p>
      <p className="fs-muted">{t('仅用于演示，操作不会发起真实退款。','Demo only. No refund will be issued.')}</p>
      {status[picked]===0?<div className="row"><Button onClick={()=>review(2)}>{cols[2]}</Button><Button kind="primary" onClick={()=>review(1)}>{cols[1]}</Button></div>:<b>{cols[status[picked]]}</b>}
    </Modal>}
  </main>
}
function MonitorView(){
  const t=useText(),[range,period]=useState(0),[metric,select]=useState(0);
  const metrics=t(['每秒请求','P95 延迟','错误比例'],['Requests / sec','P95 latency','Error rate']);
  const units=[' req/s',' ms','%'];
  const max=[2400,400,2][metric];
  const vals=Array.from({length:73},(_,i)=>{
    const n=i+range*9;
    return .38+.08*Math.cos(n*.31)+.11*Math.sin(n*.2)+.06*Math.cos(n*1.74)+.05*Math.sin(n*2.89)+
      .41*Math.exp(-Math.pow((i-(46-range*10))/2,2))+(metric===2?-.15:metric===1?-.05:.07)
  });
  const line=vals.map((v,i)=>[i*10,200-190*v].join(',')).join(' ');
  return <main className="monitor-case">
    <header className="between"><h1 className="fs-title">{t('边缘服务监控','Edge services')}</h1>
      <Seg list={t(['1 小时','24 小时','7 天'],['1 hour','24 hours','7 days'])} value={range} change={period}/></header>
    <div className="metrics">{metrics.map((m,i)=><button key={i} onClick={()=>select(i)} aria-pressed={i===metric}>
      <span>{m}</span><b>{[[1230,182,0.42],[1056,211,0.38],[1194,198,0.57]][range][i]}<small>{units[i]}</small></b></button>)}</div>
    <div className="graph">
      <div className="axis">{[1,.75,.5,.25,0].map(n=><span key={n}>{max*n}</span>)}</div>
      <svg viewBox="0 0 720 200" role="img" aria-label={metrics[metric]} preserveAspectRatio="none">
        <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
        <polygon points={'0,200 '+line+' 720,200'} fill="url(#area)"/>
        <polyline points={line} stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="times">{[['13:00','13:15','13:30','13:45','14:00'],['14:00','20:00','02:00','08:00','14:00'],['09/01','09/03','09/05','09/07']][range].map((n,i)=><span key={i}>{n}</span>)}</div>
    </div>
    <div className="between"><h2 className="fs-heading">{t('事件记录','Events')}</h2><span className="fs-caption">{t('模拟数据','Simulated data')}</span></div>
    <div className="event"><span>13:42</span><b>edge-sg</b><span>{t('延迟恢复至正常区间','Latency returned to normal')}</span><span className="fs-state" data-state="success">{t('已恢复','Resolved')}</span></div>
    <div className="event"><span>13:38</span><b>edge-sg</b><span>{t('P95 响应时间超过阈值','P95 exceeded threshold')}</span><span className="fs-state" data-state="warning">{t('告警','Alert')}</span></div>
  </main>
}


const query=new URLSearchParams(location.search);
const savedKey='frontend-studio.gallery.v1';
let saved={};
try { saved=JSON.parse(localStorage.getItem(savedKey))||{}; } catch {}
const preference=k=>query.get(k)??saved[k];
function App(){
  const [scene,move]=useState(Math.max(0,cases.findIndex(c=>c[0]===preference('scene'))));
  const [style,theme]=useState(presets.indexOf(preference('preset')));
  const [mode,switchMode]=useState(['dark','light','system'].includes(preference('theme'))?preference('theme'):'default');
  const [en,language]=useState(preference('lang')==='en');
  const [full,focus]=useState(query.get('view')==='clean');
  const [clip,setClip]=useState('');
  const [id,cn,eng,,recommended,Scene]=cases[scene],selected=style<0?recommended:style;
  const t=(zh,english)=>en?english:zh;
  const styleName=i=>i===5?t('专业桌面','Desktop'):styles[i];
  useLayoutEffect(()=>{
    document.getElementById('preset').textContent=themes[selected];
    const el=document.documentElement;
    el.lang=t('zh-CN','en');
    el.dataset.preset=presets[selected]; el.dataset.theme=mode;el.dataset.scene=id;
  },[selected,mode,en,scene]);
  useEffect(()=>{const key=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))focus(false)};
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
  useEffect(()=>{window.scrollTo(0,0);setClip('')},[scene,full]);
  useEffect(()=>{
    if(!query.size)try{localStorage.setItem(savedKey,JSON.stringify({scene:id,preset:presets[style],theme:mode,lang:en?'en':'zh-CN'}))}catch{}
  },[scene,style,mode,en]);
  function copy(){
    const text='$frontend-studio '+t('参考「'+cn+'」的布局和 '+styles[selected]+' 的视觉预设，','Use the '+eng+' layout and the '+styleName(selected)+' visual preset. ')+
      t('外观'+({default:'沿用预设',light:'浅色',dark:'深色',system:'跟随系统'})[mode]+'。按实际任务调整，先问关键需求。','Use the '+mode+' theme. Adapt to my workflow and ask about key requirements first.');
    setClip(text);
  }
  return <Labels.Provider value={en}>
    <div className={'gallery-shell'+(full?' clean':'')}>
      {!full&&<header className="top">
        <div className="logo"><LabMark/>Frontend Studio</div>
        <nav className="style-tabs">{styles.map((s,i)=><button key={s} aria-pressed={selected===i} onClick={()=>theme(i)}><Mark style={s}/>{styleName(i)}</button>)}</nav>
        <div className="top-actions">
          <label className="mode">{mode==='dark'?<Moon/>:mode==='light'?<Sun/>:<Monitor/>}
            <span>{t({default:'预设外观',light:'浅色',dark:'深色',system:'跟随系统'},{default:'Default',light:'Light',dark:'Dark',system:'System'})[mode]}</span><ChevronDown/>
            <select aria-label={t('外观','Appearance')} value={mode} onChange={e=>switchMode(e.target.value)}>
              {['default','light','dark','system'].map((m,i)=><option key={m} value={m}>{t(['预设外观','浅色','深色','跟随系统'],['Default','Light','Dark','System'])[i]}</option>)}
            </select>
          </label>
          <button className="language" title={t('Switch to English','切换至中文')} onClick={()=>language(!en)}>{t('EN','中')}</button>
          <button aria-label={t('隐藏切换栏','Hide gallery controls')} onClick={()=>focus(true)}><Maximize2/></button>
        </div>
      </header>}
      {!full&&<aside className="scene-nav">
        <div className="nav-title">{t('产品形态','Product type')}<span>10</span></div>
        <div className="scene-buttons">{cases.slice(0,10).map(([key,zh,english,Icon],i)=>
          <button key={key} aria-pressed={scene===i} data-id={key} onClick={()=>move(i)}><Icon/>{t(zh,english)}</button>)}</div>
        <div className="nav-title">{t('设计手册','Design guide')}<span>{guides.length}</span></div>
        <div className="scene-buttons guide-nav">{guides.map(([key,zh,english,Icon],i)=>
          <button key={key} aria-pressed={scene===i+10} data-id={key} onClick={()=>move(i+10)}><Icon/>{t(zh,english)}</button>)}</div>
        <label className="scene-select">{t(cn,eng)}<ChevronDown/><select aria-label={t('产品形态','Product type')} value={scene} onChange={e=>move(+e.target.value)}>{cases.map((c,i)=><option key={c[0]} value={i}>{t(c[1],c[2])}</option>)}</select></label>
        <button className="follow" aria-pressed={style<0} onClick={()=>theme(style<0?selected:-1)}>{t('跟随推荐风格','Auto style')}<span/></button>
        <button className="copy" onClick={copy}><Copy/>{t('复制设计选择','Copy selection')}</button>
        <p>{t('交互样例 · 模拟数据','Interactive samples')}</p>
      </aside>}
      <div className="fs-app demo"><Scene en={en}/></div>
      {full&&<button className="leave" title={t('返回图库 (Esc)','Return (Esc)')} aria-label={t('返回图库','Return to gallery')} onClick={()=>focus(false)}><Minimize2/></button>}
      {!!clip&&<div className="fs-app"><CopyDialog text={clip} exit={()=>setClip('')}/></div>}
    </div>
  </Labels.Provider>
}
function CopyDialog({text,exit}){
  const [status,update]=useState(0),t=useText(),field=useRef(null);
  useEffect(()=>{field.current?.select();navigator.clipboard?.writeText(text).then(()=>update(1)).catch(()=>update(2))},[text])
  return <Modal title={status===1?t('已复制到剪贴板','Copied'):t('复制到下一次会话','Copy for your next chat')} exit={exit}>
    <textarea aria-label={t('设计选择','Selection')} className="fs-field" rows={5} readOnly ref={field} value={text} onFocus={e=>e.target.select()}/>
    {status!==1&&<p className="fs-caption">{t('选中文本后按 Ctrl+C 复制。','Select text and press Ctrl+C to copy.')}</p>}
  </Modal>
}
createRoot(document.getElementById('root')).render(<App/>)
