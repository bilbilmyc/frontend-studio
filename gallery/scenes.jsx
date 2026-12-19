import {useEffect,useRef,useState} from 'react';
import {
  MessagesSquare,ImagePlus,Layers,ShoppingBag,Aperture,Users,Kanban,Headphones,Workflow,
  TentTree,ArrowUp,ArrowUpRight,ArrowRight,Check,X,Plus,Square,Paperclip,
  Sparkles,CircleCheck,Cloud,HardDrive,Heart,MessageCircle,SlidersHorizontal
} from 'lucide-react';
import {useText,Art,Button,Seg,Modal,Stepper,photos} from './shared.jsx';
import {Flow,Player,Expedition} from './immersive.jsx';

export const moreScenes=[
  ['chat','AI 对话','AI chat',MessagesSquare,2,Chat],
  ['generate','AI 生成工作台','Generation',ImagePlus,5,Generate],
  ['saas','SaaS 官网','SaaS website',Layers,6,SaaS],
  ['shop','电商商城','Shop',ShoppingBag,11,Shop],
  ['portfolio','个人作品集','Portfolio',Aperture,9,Portfolio],
  ['feed','社区信息流','Community',Users,7,Feed],
  ['board','项目看板','Project board',Kanban,1,Board],
  ['player','影音播放','Media player',Headphones,14,Player],
  ['flow','流程编辑器','Workflow',Workflow,3,Flow],
  ['game','游戏与娱乐','Adventure',TentTree,10,Expedition]
];

function Chat(){
  const t=useText(),[active,choose]=useState(0),[model,select]=useState('Sketch'),
    [threads,set]=useState([{title:['行前清单','Packing list'],draft:'',items:[]},{title:['取景计划','Shot list'],draft:'',items:[]}]);
  const thread=threads[active],current=thread.items.at(-1),busy=current?.running;
  const patch=(i,fn)=>set(old=>old.map((row,j)=>i===j?{...row,...fn(row)}:row));
  const amend=(i,f)=>patch(i,row=>({items:row.items.map((item,j)=>j===row.items.length-1?{...item,...f(item)}:item)}));
  const pane=useRef(null);
  const streaming=threads.some(r=>r.items.at(-1)?.running);
  useEffect(()=>{
    if(!streaming)return;
    const id=setInterval(()=>set(old=>old.some(r=>r.items.at(-1)?.running)?old.map(r=>{
      const item=r.items.at(-1);
      if(!item?.running)return r;
      const len=item.len+2;
      return {...r,items:[...r.items.slice(0,-1),{...item,len,running:len<item.reply.length}]};
    }):old),70);
    return ()=>clearInterval(id);
  },[streaming]);
  useEffect(()=>{pane.current.scrollTop=pane.current.scrollHeight},[active,current]);
  const send=()=>{
    if(!thread.draft.trim()||busy)return;
    const reply=model==='Sketch'?t('先选一个主拍摄点，把路线、道具和备用机位写在同一张清单上。','Pick a main location. Add the route, gear and a backup angle to one list.'):t('拍摄表已分成清晨、正午和黄昏三段。每段预留半小时转场，最后备份素材。','Split the shoot into dawn, noon and dusk. Allow half an hour for travel and back up the footage.');
    patch(active,r=>({draft:'',file:'',items:[...r.items,{prompt:r.draft.trim(),file:r.file,model,reply,len:0,running:true}]}));
  };
  return <main className="chat-view">
    <aside className="fs-stack"><strong className="word"><MessagesSquare/>Quill</strong>
      <Button onClick={()=>{choose(threads.length);set([...threads,{title:['新对话 '+(threads.length+1),'Chat '+(threads.length+1)],items:[],draft:''}])}}><Plus/>{t('新建对话','New chat')}</Button>
      <div className="thread-list">{threads.map((r,i)=><Button kind="quiet" key={i} aria-pressed={i===active} onClick={()=>choose(i)}>{t(...r.title)}{r.items.at(-1)?.running?' ···':''}</Button>)}</div>
    </aside>
    <section className="fs-stack">
      <header className="between"><strong>{t(...thread.title)}</strong><select aria-label={t('模型','Model')} value={model} onChange={e=>select(e.target.value)}><option>Sketch</option><option>Outline</option></select></header>
      <article ref={pane} aria-live="polite">
        {!active&&<><p className="question">{t('周末要去山里拍日出，帮我列一份轻装清单。','What should I pack for a sunrise shoot in the hills?')}</p>
          <b><Sparkles/> Quill</b><p>{t('相机带一支常用镜头就够了。再装上备用电池、轻便脚架和一块镜头布。把头灯放在外袋，抵达时不用翻包。','Take one familiar lens, a spare battery, a light tripod and a lens cloth. Put a headlamp in the outside pocket for an early start.')}</p></>}
        {active===1&&<p>{t('从远景到特写，先列出你想拍的三个画面。','Start with three frames, from a wide shot to a close-up.')}</p>}
        {thread.items.map((item,i)=><div key={i}><p className="question">{item.file&&<small>{item.file}<br/></small>}{item.prompt}</p>
          <b><Sparkles/> {item.model}</b><p>{item.reply.slice(0,item.len)}{item.running?' ▍':''}</p></div>)}
      </article>
      <form className="fs-panel fs-stack" onSubmit={e=>{e.preventDefault();send()}}>
        <textarea rows="2" aria-label={t('消息','Message')} value={thread.draft} placeholder={t('继续提问…','Ask a follow-up…')} onChange={e=>patch(active,()=>({draft:e.target.value}))}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
        <div className="between"><label className="attach"><Paperclip/>{thread.file||t('附件','Attach')}<input type="file" onChange={e=>{const file=e.target.files[0]?.name;patch(active,()=>({file}));e.target.value=''}}/></label>
          {busy?<Button type="button" onClick={e=>{e.preventDefault();amend(active,()=>({running:false}))}}><Square/>{t('停止','Stop')}</Button>:
            <Button kind="primary" type="submit" disabled={!thread.draft.trim()} aria-label={t('发送','Send')}><ArrowUp/></Button>}</div>
      </form>
      <small className="fs-muted">{t('模拟回复 · 附件仅读取文件名','Simulated replies · filenames only')}</small>
    </section>
  </main>
}

function Generate(){
  const t=useText(),[value,edit]=useState(''),[source,ref]=useState(6),[ratio,crop]=useState(0),
    [jobs,set]=useState([{source:6,ratio:0,prompt:'Dolomites',done:true,output:4}]),[pick,show]=useState(0),[split,compare]=useState(55);
  const job=jobs[pick],pending=jobs.findIndex(j=>!j.done);
  useEffect(()=>{
    if(pending<0)return;
    const timer=setTimeout(()=>set(old=>old.map((j,i)=>i===pending?{...j,done:true}:j)),1400);
    return ()=>clearTimeout(timer);
  },[pending]);
  const add=()=>{
    set([...jobs,{source,prompt:value||t('山谷日落，暖色调','Warm sunset over a valley'),ratio,done:false,output:source===5?2:source===3?0:4}]);
    show(jobs.length);
  };
  return <main className="gen-view fs-stack">
    <header className="between"><strong className="word"><Layers/>Aperture</strong><small className="fs-muted">{t('模拟生成 · 内置样片','Demo · sample images')}</small></header>
    <div className="gen-body">
      <aside className="fs-stack">
        <label>{t('画面描述','Prompt')}<textarea rows="4" className="fs-field" value={value} onChange={e=>edit(e.target.value)} placeholder={t('山谷日落，暖色调','Warm sunset over a valley')}/></label>
        <div>{t('参考图','Reference')}<div className="thumbs">{[6,3,5].map(n=><button key={n} aria-pressed={n===source} onClick={()=>ref(n)}><Art n={n}/></button>)}</div></div>
        <Seg list={['16:9','1:1','4:5']} value={ratio} change={crop}/>
        <Button kind="primary" onClick={add}><Sparkles/>{t('加入生成队列','Queue image')}</Button>
      </aside>
      <section className="fs-stack">
        <div className="split-art fs-depth" style={{aspectRatio:['16/9','1','4/5'][job.ratio],maxWidth:['100%','430px','340px'][job.ratio]}}>
          <Art n={job.output}/><Art n={job.source} style={{clipPath:'inset(0 '+(100-split)+'% 0 0)'}}/>
          <i style={{left:split+'%'}}/>{!job.done&&<b>{t('正在生成样例…','Rendering sample…')}</b>}
        </div>
        <input type="range" aria-label={t('对比参考图','Compare reference')} value={split} onChange={e=>compare(+e.target.value)}/>
        <div className="between"><small>{t('参考图','Before')}</small><small>{t('结果','After')}</small></div>
      </section>
    </div>
    <footer><b>{t('任务记录','History')} · {jobs.length}</b><div className="thumbs">{jobs.map((j,i)=>
      <button title={j.prompt} key={i} aria-pressed={pick===i} onClick={()=>{show(i);crop(j.ratio);ref(j.source);edit(j.prompt)}}><Art n={j.output}/>{j.done?<Check/>:'…'}</button>)}</div></footer>
  </main>
}

function SaaS(){
  const t=useText(),[dialog,show]=useState(''),[synced,sync]=useState(false);
  return <main className="saas-view">
    <header className="between"><strong className="word"><Layers/>Relay</strong><Button kind="quiet" onClick={()=>show('plans')}>{t('方案与定价','Plans & pricing')}<ArrowUpRight/></Button></header>
    <section className="saas-main fs-hero">
      <article><h1 className="fs-display">{t('文件交付，','Share files.')}<br/>{t('心里有数。','Stay in sync.')}</h1>
        <p>{t('把项目文件整理成一个链接。客户无需注册就能预览，下载进度随时可查。','Send a project in one link. Clients can preview without signing up, and you can see what’s been delivered.')}</p>
        <Button kind="primary" onClick={()=>show('trial')}>{t('体验交付流程','Try a delivery')}<ArrowRight/></Button></article>
      <div className="saas-window fs-panel fs-depth">
        <div className="between"><b className="word"><Cloud/>{t('交付空间','Deliveries')}</b><span className="fs-caption">Studio 01</span></div>
        <Art n={0}/><b className="fs-heading">{t('松间宅 · 项目精选','Pine House · Selects')}</b>
        <div className="between"><span className="fs-muted">12 JPG · 48 MB</span><span className="fs-state" data-state="success"><CircleCheck/> {synced?t('已交付','Delivered'):t('已就绪','Ready')}</span></div>
      </div>
    </section>
    <footer className="fs-bento">{[[HardDrive,t('统一归档','Archive projects')],[SlidersHorizontal,t('控制访问','Control access')],[CircleCheck,t('核对交付','Track delivery')]].map(([Icon,label])=><span key={label}><Icon/>{label}</span>)}</footer>
    {dialog&&<Modal title={dialog==='plans'?t('选择方案','Choose a plan'):t('模拟交付','Sample delivery')} exit={()=>show('')}>
      {dialog==='plans'?<><p>{t('个人 · 10 GB · 免费','Personal · 10 GB · Free')}</p><p>{t('团队 · 1 TB · 每月 ¥69','Team · 1 TB · ¥69/month')}</p>
        <Button onClick={()=>show('trial')}>{t('试用个人版','Try Personal')}</Button></>:<><p>{t('松间宅 · 12 个文件。仅演示状态变化，不发送文件。','Pine House · 12 files. Preview only. No files will be sent.')}</p>
        <Button kind="primary" onClick={()=>{sync(true);show('')}}>{t('完成演示','Finish demo')}</Button></>}
    </Modal>}
  </main>
}

function Shop(){
  const t=useText(),[filter,choose]=useState(0),[detail,open]=useState(null),[size,select]=useState(0),[qty,set]=useState(1),[cart,save]=useState([]),[step,go]=useState('');
  const prints=[6,2,3,4,0,5],price=s=>s?268:168;
  const list=prints.filter(n=>!filter||(filter===1?[6,3,4]:[2,0,5]).includes(n));
  return <main className="shop-view fs-stack">
    <header className="between"><h1 className="fs-title">Field Editions</h1><Button onClick={()=>go('cart')}><ShoppingBag/>{t('购物袋','Bag')} · {cart.reduce((p,c)=>p+c.qty,0)}</Button></header>
    <Seg list={[t('全部版画','All prints'),t('山野','Hills'),t('海岸','Coast')]} value={filter} change={choose}/>
    <section className="print-grid fs-bento">{list.map(n=><button className="fs-interactive" key={n} onClick={()=>{open(n);select(0);set(1)}}><Art n={n}/><span className="between"><b>{t(...photos[n])}</b><span>¥168+</span></span></button>)}</section>
    {detail!==null&&<Modal title={t(...photos[detail])} exit={()=>open(null)}><Art n={detail}/>
      <div className="between"><Seg list={['A4','A3']} value={size} change={select}/><Stepper value={qty} change={set}/></div>
      <Button kind="primary" onClick={()=>{save([...cart,{n:detail,size,qty}]);open(null);go('cart')}}>{t('加入购物袋','Add to bag')} · ¥{qty*price(size)}</Button>
    </Modal>}
    {step&&<Modal title={step==='ordered'?t('模拟订单完成','Demo order placed'):step==='cart'?t('购物袋','Shopping bag'):t('核对订单','Review order')} exit={()=>go('')}>
      {step==='ordered'?<p>{t('这是体验订单，未扣款。','Preview only. No payment taken.')}</p>:!cart.length?<p>{t('购物袋为空','Your bag is empty')}</p>:<>
        {cart.map((c,i)=><div className="between" key={i}><span>{t(...photos[c.n])} · A{c.size?3:4} × {c.qty}</span><b>¥{price(c.size)*c.qty}</b>{step==='cart'&&<Button aria-label={t('移除','Remove')} onClick={()=>save(cart.filter((_,j)=>j!==i))}><X/></Button>}</div>)}
        <Button kind="primary" onClick={()=>{if(step==='cart')go('review');else{go('ordered');save([])}}}>{step==='cart'?t('结算','Checkout'):t('模拟下单','Place demo order')} · ¥{cart.reduce((p,c)=>p+c.qty*price(c.size),0)}</Button></>}
    </Modal>}
  </main>
}

function Portfolio(){
  const t=useText(),[detail,show]=useState(null);
  const works=[[0,'栖居','Dwelling','2026'],[2,'风与海','Tidal study','2025'],[3,'林隙','Canopy','2024']];
  return <main className="folio-view">
    <header className="between"><strong>{t('沈遥','Yao Shen')} · {t('摄影师','Photographer')}</strong>
      <Button kind="quiet" onClick={()=>show(-1)}>{t('联系我','Contact')}<ArrowUpRight/></Button></header>
    <div className="folio-intro"><h1 className="fs-display">{t('在光影之间','Light & shadow')}</h1><p>{t('常驻杭州，记录建筑与环境的关系。','Based in Hangzhou, exploring how buildings meet the landscape.')}</p></div>
    <section className="folio-grid fs-bento">{works.map(([n,z,e,date],i)=><button className="fs-interactive" key={n} onClick={()=>show(i)}><Art n={n} cls={i?'':'fs-depth'}/><span className="between">{t(z,e)}<small>{date}</small></span></button>)}</section>
    {detail!==null&&<Modal title={detail<0?t('项目合作','Commissions'):t(...works[detail].slice(1))} exit={()=>show(null)}>
      {detail<0?<p>{t('建筑摄影与出版合作','Architecture & publishing')} · yao@example.com</p>:<>
        <Art n={works[detail][0]}/><p>{t(['沿坡地的窗，追踪松林里不断变化的光线。','黑砂显出每一道浪花的轨迹。','一束侧光，照亮林间小径。'][detail],['Following light through the windows of a house among pines.','Each wave leaves a line on the black sand.','A shaft of light reveals the trail.'][detail])}</p>
        <Button onClick={()=>show((detail+1)%3)}>{t('下一组','Next series')}<ArrowRight/></Button></>}
    </Modal>}
  </main>
}

function Feed(){
  const t=useText(),[tab,choose]=useState(0),[draft,edit]=useState(''),[rows,set]=useState([
    {id:1,name:'Lin',photo:3,copy:['走进清晨的松林。','A morning in the pines.'],count:18,following:true},
    {id:2,name:'Kai',photo:5,copy:['今天的落日像一张旧唱片。','A sunset like an old record.'],count:9}
  ]);
  const update=(id,data)=>set(old=>old.map(r=>id===r.id?{...r,...data}:r));
  return <main className="feed-view fs-stack">
    <header className="between"><h1 className="fs-title">{t('山野来信','Field Notes')}</h1><Seg list={[t('推荐','Discover'),t('关注','Following')]} value={tab} change={choose}/></header>
    <form className="between" onSubmit={e=>{e.preventDefault();set([{id:Date.now(),own:true,copy:[draft,draft],count:0},...rows]);edit('')}}>
      <input className="fs-field" value={draft} aria-label={t('动态','Post')} placeholder={t('分享路上的见闻…','Share a field note…')} onChange={e=>edit(e.target.value)}/><Button disabled={!draft.trim()} kind="primary">{t('发布','Post')}</Button>
    </form>
    {rows.filter(r=>!tab||r.own||r.following).map(r=><article className="fs-stack" key={r.id}>
      <div className="between"><b>{r.own?t('我','You'):r.name}</b>{!r.own&&<Button kind="quiet" aria-pressed={!!r.following} onClick={()=>update(r.id,{following:!r.following})}>{r.following?t('已关注','Following'):t('关注','Follow')}</Button>}</div>
      <p>{t(...r.copy)}</p>{r.photo&&<Art n={r.photo}/>}
      <div className="row"><Button kind="quiet" aria-label={t('喜欢','Like')} aria-pressed={!!r.liked} onClick={()=>update(r.id,{liked:!r.liked})}><Heart fill={r.liked?'currentColor':'none'}/>{r.count+Number(!!r.liked)}</Button>
        <Button kind="quiet" aria-expanded={!!r.open} onClick={()=>update(r.id,{open:!r.open})}><MessageCircle/>{t('评论','Comments')} {r.comments?.length||0}</Button></div>
      {r.open&&<><div>{r.comments?.map((msg,i)=><p key={i}>{msg}</p>)}</div>
        <form className="between" onSubmit={e=>{e.preventDefault();update(r.id,{comments:[...r.comments||[],r.draft],draft:''})}}><input className="fs-field" aria-label={t('回复内容','Reply')} value={r.draft||''} onChange={e=>update(r.id,{draft:e.target.value})}/><Button disabled={!r.draft?.trim()}>{t('回复','Reply')}</Button></form></>}
    </article>)}
    {tab===1&&!rows.some(r=>r.own||r.following)&&<p>{t('关注一位作者后会在这里看到新动态。','Follow someone to see their updates here.')}</p>}
  </main>
}

function Board(){
  const t=useText(),[rows,set]=useState([
    [0,'整理场景参考','Collect references','Lin','09/16'],[0,'声音采样','Record ambience','Kai','09/18'],
    [1,'湖畔外景','Lakeside shoot','Zoe','09/12'],[2,'确定脚本','Approve script','Lin','09/08']
  ]),[draft,edit]=useState(''),[picked,pick]=useState(null);
  const status=[t('待开始','To do'),t('进行中','In progress'),t('已完成','Done')];
  const patch=(i,k,v)=>set(rows.map((r,j)=>i!==j?r:r.map((c,x)=>x===k?v:c)));
  return <main className="board-view fs-stack">
    <header className="between"><h1 className="fs-title">{t('九月 · 旅行短片','September film')}</h1>
      <form className="row" onSubmit={e=>{e.preventDefault();set([...rows,[0,draft,draft,'Lin','09/20']]);edit('')}}><input className="fs-field" aria-label={t('任务名','Task title')} placeholder={t('新建任务','Add a task')} value={draft} onChange={e=>edit(e.target.value)}/><Button kind="primary" disabled={!draft.trim()} aria-label={t('新建','Add')}><Plus/></Button></form>
    </header>
    <div className="board-lanes">{status.map((title,col)=><section key={col} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const val=e.dataTransfer.getData('application/x-studio-task');if(val&&rows[+val])patch(+val,0,col)}}>
      <div className="between"><b>{title}</b><small>{rows.filter(r=>r[0]===col).length}</small></div>
      {rows.map(([stage,z,en,owner,date],i)=>stage===col&&<article draggable key={i} className="fs-panel fs-stack" onDragStart={e=>e.dataTransfer.setData('application/x-studio-task',String(i))}>
        <button onClick={()=>pick(i)}>{t(z,en)}<ArrowUpRight/></button>{i===2&&<Art n={5}/>}
        <div className="between fs-caption"><b>{owner} · {date}</b><select aria-label={t('移动任务','Move task')} value={col} onChange={e=>patch(i,0,+e.target.value)}>{status.map((s,k)=><option key={k} value={k}>{s}</option>)}</select></div>
      </article>)}
    </section>)}</div>
    {picked!==null&&<Modal title={t(rows[picked][1],rows[picked][2])} exit={()=>pick(null)}>
      <label>{t('负责人','Owner')}<select className="fs-field" value={rows[picked][3]} onChange={e=>patch(picked,3,e.target.value)}>{['Lin','Zoe','Kai'].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>{t('截止日期','Due date')}<input className="fs-field" type="date" value={'2026-'+rows[picked][4].replace('/','-')} min="2026-01-01" max="2026-12-31" onChange={e=>{if(e.target.value&&e.target.validity.valid)patch(picked,4,e.target.value.slice(5).replace('-','/'))}}/></label>
    </Modal>}
  </main>
}
