import {useEffect,useRef,useState} from 'react';
import {
  Activity, ArrowDownUp, ArrowUpRight, ChartNoAxesCombined, Check, ChevronLeft, ChevronRight,
  CircleAlert, CircleCheck, CircleHelp, Clock3, CloudOff, Columns2, Download, Eye, EyeOff,
  FileImage, Folder, History, Image, Layers, LayoutGrid, LockKeyhole, MoreHorizontal, MousePointer2,
  Plus, RefreshCw, Search, Settings2, Shapes, Trash2, UploadCloud, X
} from 'lucide-react';

export const guides=[
  ['components','交互组件','Components',LayoutGrid,1,Components],
  ['states','状态与恢复','Recovery',Activity,0,States],
  ['data','指标与图表','Data display',ChartNoAxesCombined,4,Data],
  ['icons','图标与动效','Icons & motion',Shapes,3,Icons],
  ['compare','设计正反例','Before & after',Columns2,2,Compare]
];
const words=en=>(zh,eng)=>en?eng:zh;
function Btn({kind='',...props}){return <button type="button" className="fs-button" data-kind={kind} {...props}/>}
function Head({title,hint,children}){
  return <header className="guide-heading"><div><h1 className="fs-title">{title}</h1><p className="fs-muted">{hint}</p></div>{children}</header>
}
function Toggle({on,change,children}){
  return <div className="fs-row spread"><span>{children}</span><button className="fs-toggle" role="switch" aria-label={children} aria-checked={on} onClick={()=>change(!on)}/></div>
}
function Choice({items,idx,change,label}){
  return <div role="group" aria-label={label} className="fs-row guide-choices">{items.map((s,i)=>
    <Btn key={i} aria-pressed={i===idx} onClick={()=>change(i)}>{s}</Btn>)}</div>
}
function Popup({title,close,drawer,children}){
  const ref=useRef(null);
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close()},[]);
  function dismiss(){ref.current.close();close()}
  return <dialog ref={ref} aria-label={title} onCancel={close} className={'fs-dialog'+(drawer?' fs-drawer':'')}>
    <div className="fs-stack">
      <div className="fs-row spread"><h2 className="fs-heading">{title}</h2><Btn kind="quiet" aria-label="Close" onClick={dismiss}><X/></Btn></div>
      {children}
    </div>
  </dialog>
}
function Tabs({prefix,items,idx,change}){
  const buttons=useRef([]);
  function key(e){
    const next={ArrowLeft:(idx+items.length-1)%items.length,ArrowRight:(idx+1)%items.length,Home:0,End:items.length-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();change(next);buttons.current[next].focus()
  }
  return <div className="fs-tabs" role="tablist" aria-label={items.join(' / ')}>{items.map((s,i)=>
    <button key={i} ref={b=>buttons.current[i]=b} id={prefix+'tab'+i} aria-controls={prefix+'preview-panel'} role="tab" aria-selected={i===idx} tabIndex={i===idx?0:-1} onKeyDown={key} onClick={()=>change(i)}>{s}</button>)}</div>
}
const files=['Glacier.jpg','Alpine.jpg','Coast.jpg','Stone.jpg','Autumn.jpg','Snow.jpg'];
function Components({en,prefix=''}){
  const t=words(en),[tab,switchTab]=useState(0),[popup,show]=useState(''),[notice,toast]=useState(''),
    [pwd,password]=useState(''),[visible,reveal]=useState(false),[sync,toggle]=useState(true),
    [q,filter]=useState(''),[ascending,sort]=useState(null),[page,flip]=useState(0),[picked,select]=useState([]),
    [rows,update]=useState(files),[hidden,hide]=useState(false),[tag,search]=useState(''),
    [tags,setTags]=useState(['Web']),[format,choose]=useState('WebP'),[date,schedule]=useState('2026-06-16');
  const prev=useRef(null),actions=useRef(null);
  const matches=rows.filter(f=>f.toLowerCase().includes(q.toLowerCase()));
  if(ascending!==null) matches.sort((a,b)=>ascending?a.localeCompare(b):b.localeCompare(a));
  const invalid=!!pwd&&pwd.length<8, shown=matches.slice(page*3,page*3+3);
  useEffect(()=>{if(notice){const id=setTimeout(()=>toast(''),3500);return()=>clearTimeout(id)}},[notice]);
  function close(){show('');requestAnimationFrame(()=>prev.current?.focus())}
  function open(e,name){prev.current=e.currentTarget;show(name)}
  function notify(msg){actions.current.open=false;toast(msg)}
  function remove(){
    update(rows.filter(f=>!picked.includes(f)));select([]);flip(0);close();toast(t('已移出列表','Removed from list'))
  }
  return <main className="guide">
    <Head title={t('导出设置','Export settings')} hint={t('切换上方风格，对照同一组操作。','Switch presets to compare the same controls.')}>
      <div className="fs-row">
        <Btn onClick={e=>open(e,'settings')}><Settings2/>{t('偏好','Preferences')}</Btn>
        <Btn kind="primary" disabled={invalid||!rows.length} onClick={()=>toast(t('导出设置已保存','Export settings saved'))}><Check/>{t('保存设置','Save settings')}</Btn>
      </div>
    </Head>
    <div className="guide-grid">
      <section className="fs-panel fs-stack">
        <Tabs prefix={prefix} items={[t('基本设置','General'),t('标签','Labels')]} idx={tab} change={switchTab}/>
        <div id={prefix+'preview-panel'} role="tabpanel" aria-labelledby={prefix+'tab'+tab} className="fs-stack">
          {!tab?<><label>{t('输出格式','Format')}<select className="fs-field" value={format} onChange={e=>choose(e.target.value)}><option>WebP</option><option>PNG</option><option>JPEG</option></select></label>
            <label>{t('计划日期','Scheduled date')}<input type="date" className="fs-field" value={date} onChange={e=>schedule(e.target.value)}/></label>
            <div><label htmlFor={prefix+'pass'}>{t('演示密码','Demo password')}</label>
              <div className="fs-row secret"><input id={prefix+'pass'} className="fs-field" autoComplete="off" type={visible?'text':'password'} value={pwd} aria-invalid={invalid} aria-describedby={prefix+'pass-hint'} onChange={e=>password(e.target.value)} placeholder={t('可选，仅输入虚构内容','Optional, use dummy text')}/>
              <Btn aria-label={t('显示密码','Show password')} kind="icon" aria-pressed={visible} onClick={()=>reveal(!visible)}>{visible?<EyeOff/>:<Eye/>}</Btn></div>
              <span id={prefix+'pass-hint'} className={invalid?'fs-error':'fs-caption'}>{invalid?t('请再输入 '+(8-pwd.length)+' 个字符','Enter '+(8-pwd.length)+' more characters'):t('至少 8 个字符','8 characters minimum')}</span>
            </div>
            <Toggle on={sync} change={toggle}>{t('保留元数据','Keep metadata')}</Toggle></>:
            <><input className="fs-field" type="search" aria-label={t('查找标签','Find labels')} placeholder={t('搜索标签','Search labels')} value={tag} onChange={e=>search(e.target.value)}/>
            {['Web','Social','Print','Backup'].filter(v=>v.toLowerCase().includes(tag.toLowerCase())).map(v=>
              <label className="fs-row" key={v}><input type="checkbox" checked={tags.includes(v)} onChange={e=>setTags(e.target.checked?[...tags,v]:tags.filter(x=>x!==v))}/>{v}</label>)}
            <span className="fs-caption">{t('已选 ','Selected ')}{tags.join(' · ')||'—'}</span></>}
        </div>
      </section>
      <section className="fs-panel fs-stack">
        <div className="fs-row spread"><h2 className="fs-heading">{t('文件列表','Files')}</h2>
          <div className="fs-row"><span className="fs-tip" data-dismissed={hidden} onMouseEnter={()=>hide(false)} onFocus={()=>hide(false)} onKeyDown={e=>e.key==='Escape'&&hide(true)}>
            <Btn kind="quiet" aria-label={t('帮助','Help')} aria-describedby={prefix+'tip'} onClick={()=>toast(t('跨页保留勾选','Selections span pages'))}><CircleHelp/></Btn>
            <span id={prefix+'tip'} role="tooltip">{t('跨页保留勾选','Selections span pages')}</span></span>
            <details ref={actions} className="guide-menu" onKeyDown={e=>{if(e.key==='Escape'){actions.current.open=false;actions.current.querySelector('summary').focus()}}}>
              <summary className="fs-button" aria-label={t('更多操作','More actions')}><MoreHorizontal/></summary>
              <div className="fs-menu">
                <Btn kind="quiet" onClick={()=>{select(matches);notify(t('已选全部匹配项','Selected all matches'))}}>{t('选择全部匹配项','Select all matches')}</Btn>
                <Btn kind="quiet" onClick={()=>{update(files);filter('');select([]);flip(0);notify(t('示例已还原','Demo restored'))}}>{t('还原示例','Reset demo')}</Btn>
              </div>
            </details>
          </div>
        </div>
        <div className="search"><Search/><input className="fs-field" type="search" aria-label={t('搜索文件','Find files')} placeholder={t('搜索文件','Find files')} value={q} onChange={e=>{filter(e.target.value);flip(0)}}/></div>
        <table className="fs-table"><thead><tr><th aria-sort={ascending===null?'none':ascending?'ascending':'descending'}><button onClick={()=>{sort(!ascending);flip(0)}}>{t('文件名','File name')}<ArrowDownUp/></button></th><th>{t('格式','Format')}</th></tr></thead>
        <tbody>{shown.map(f=><tr key={f} data-selected={picked.includes(f)}><td><label className="fs-row"><input type="checkbox" checked={picked.includes(f)} onChange={e=>select(e.target.checked?[...picked,f]:picked.filter(v=>v!==f))}/>{f}</label></td><td>{format}</td></tr>)}</tbody></table>
        {!matches.length&&<p role="status" className="fs-muted">{q?t('没有匹配的文件，试试其他关键词。','No matches. Try another term.'):t('没有文件，可在更多操作中还原示例。','No files. Reset from More actions.')}</p>}
        <div className="fs-row spread"><Btn kind="danger" disabled={!picked.length} onClick={e=>open(e,'remove')}><Trash2/>{t('移除','Remove')} ({picked.length})</Btn>
          <div className="fs-row"><Btn kind="icon" aria-label={t('上一页','Previous page')} disabled={!page} onClick={()=>flip(page-1)}><ChevronLeft/></Btn>
            <span className="fs-number">{page+1} / {Math.max(1,Math.ceil(matches.length/3))}</span>
            <Btn kind="icon" aria-label={t('下一页','Next page')} disabled={(page+1)*3>=matches.length} onClick={()=>flip(page+1)}><ChevronRight/></Btn></div>
        </div>
      </section>
    </div>
    {notice&&<div className="fs-toast fs-row" role="status"><CircleCheck/>{notice}</div>}
    {popup==='remove'&&<Popup title={t('移除所选文件？','Remove selected files?')} close={close}>
      <div>{t('仅从本次导出移除，保留源文件。','Original files will be kept.')}<p className="fs-caption">{picked.join(' · ')}</p></div>
      <div className="fs-row"><Btn onClick={close}>{t('取消','Cancel')}</Btn><Btn kind="danger" onClick={remove}>{t('确认移除','Confirm removal')}</Btn></div>
    </Popup>}
    {popup==='settings'&&<Popup title={t('导出偏好','Export preferences')} close={close} drawer>
      <Toggle on={sync} change={toggle}>{t('保留元数据','Keep metadata')}</Toggle>
      <span className="fs-caption">{t('与基本设置同步。','Synced with General.')}</span>
    </Popup>}
  </main>
}


function States({en}){
  const t=words(en),[idx,change]=useState(4),[file,setFile]=useState('Coast.jpg'),[over,drag]=useState(false),
    [progress,setProgress]=useState(0),[running,run]=useState(false),[restored,restore]=useState(false);
  const options=[
    ['首次使用','First visit','选择要上传的文件','Choose files to upload','演示只读取文件名，不传输内容。','Demo only reads the file name. Nothing leaves this page.',UploadCloud],
    ['加载中','Loading','正在读取队列','Loading queue','上次上传记录会在这里显示。','Recent uploads will appear here.',Clock3],
    ['处理中','Processing','正在上传','Uploading','可随时取消，已完成的文件保留。','You can cancel without losing completed files.',UploadCloud],
    ['成功','Success','3 个文件全部就绪','3 files ready','已存入「夏日」相册。','Saved to the Summer album.',CircleCheck],
    ['部分成功','Partial','2 个已完成，1 个上传中断','2 saved, 1 interrupted','连接超时。重试仅处理失败的文件。','Connection timed out. Retry affects only the failed file.',CircleAlert],
    ['失败','Failed','上传未完成','Upload failed','连接超时，原文件已保留。','Connection timed out. The original is safe.',CircleAlert],
    ['离线','Offline','等待网络连接','Waiting for a connection','队列已暂停。连接恢复后继续。','Queue paused. Resume when back online.',CloudOff],
    ['无权限','Access denied','当前相册为只读','Album is read-only','请改用有写入权限的相册。','Select an album you can edit.',LockKeyhole],
    ['无结果','No results','未找到匹配项','No matches','清除搜索条件即可看见所有记录。','Clear filters to see all files.',Search],
    ['长文件名','Long names','请核对源文件','Check the source file','保留完整文件名和扩展名。','Keep the full name and file extension.',FileImage],
    ['已取消','Cancelled','上传已取消','Upload cancelled','保留已完成的文件，未完成的可以重试。','Completed files are safe. Retry the remaining file.',History]
  ];
  const row=options[idx],Icon=row[6];
  function pick(i){run(false);restore(false);change(i);setProgress(42);setFile('Coast.jpg')}
  function send(f){if(!f)return;setFile(f);change(2);setProgress(0);run(true)}
  useEffect(()=>{
    if(!running)return;
    const id=setInterval(()=>setProgress(p=>Math.min(100,p+5)),140);
    return ()=>clearInterval(id)
  },[running]);
  useEffect(()=>{if(running&&progress===100){run(false);change(3)}},[running,progress]);
  const fileName=idx===9?'Coast_2026-06-16_Atlantic-Pacific_海岸沿线素材_Archival_Export_001_@2x_Final_v12_Delivery.jpg':file;
  const ok=[2,3,4,9,10].includes(idx);
  const retry=[5,4,10].includes(idx);
  return <main className="guide">
    <Head title={t('上传队列','Upload queue')} hint={t('选中一种状态，试试用户接下来能做什么。','Choose a state and try the next action.')}/>
    <div className="guide-recovery">
      <Choice label={t('状态','State')} items={options.map(o=>t(o[0],o[1]))} idx={idx} change={pick}/>
      <section className="fs-panel fs-stack live-state">
        <div aria-live="polite" className="fs-stack">
          <div className="state-symbol" data-status={idx===3?'done':retry?'error':''}><Icon/></div>
          <h2 className="fs-heading">{t(row[2],row[3])}</h2><p className="fs-muted">{t(row[4],row[5])}</p>
        </div>
        {idx===0?<label className="fs-drop" data-over={over} onDragOver={e=>{e.preventDefault();drag(true)}} onDragLeave={()=>drag(false)} onDrop={e=>{e.preventDefault();drag(false);send(e.dataTransfer.files[0]?.name)}}>
          <Plus/>{t('拖入文件或点击选择','Drop a file or browse')}
          <input className="fs-sr" type="file" onChange={e=>send(e.target.files[0]?.name)}/>
        </label>:idx===1?<div className="guide-skeleton" aria-busy="true"><i/><i/><i/></div>:
          ![7,8].includes(idx)&&<div>{[...(ok?['Alpine.jpg','Glacier.jpg']:[]),fileName].map((f,i)=>
            <div key={i} className="guide-file"><FileImage/><span>{f}</span>
              {i===2&&idx===2?<span className="fs-number">{progress}%</span>:
                i===2&&idx===9?<span className="fs-muted">1.2 MB</span>:
                ok&&(i<2||idx===3)?<span className="fs-state" data-state="success">{t('已完成','Done')}</span>:
                <span className="fs-state" data-state={retry?'error':'warning'}>{idx===10?t('已取消','Cancelled'):retry?t('未完成','Failed'):t('暂停','Paused')}</span>}
            </div>)}</div>}
        {idx===2&&<progress aria-label={t('进度','Progress')} max={100} value={progress}/>}
        <div className="fs-row">
          {retry&&<Btn kind="primary" onClick={()=>send(file)}><RefreshCw/>{idx===4?t('仅重试 1 项','Retry 1 file'):t('重试','Retry')}</Btn>}
          {idx===2&&<Btn onClick={()=>{run(false);change(10)}}>{t('取消上传','Cancel upload')}</Btn>}
          {idx===6&&<Btn onClick={()=>restored?send(file):restore(true)}>{restored?t('继续上传','Resume'):t('模拟恢复网络','Simulate reconnect')}</Btn>}
          {idx===7&&<Btn onClick={()=>pick(0)}>{t('切换到个人相册','Use personal album')}</Btn>}
          {idx===8&&<Btn onClick={()=>pick(3)}>{t('清除筛选','Clear filters')}</Btn>}
          {[1,3,4,5,9,10].includes(idx)&&<Btn kind="quiet" onClick={()=>pick(0)}>{t('选择新文件','Select new file')}</Btn>}
        </div>
      </section>
    </div>
  </main>
}

function Data({en}){
  const t=words(en),[range,change]=useState(0),[selected,focus]=useState(6);
  const series=range?[14,20,38,23,28,52,49]:[12,30,18,43,36,48,54];
  const ticks=range?['01','05','09','13','17','21','25']:['19','20','21','22','23','24','25'];
  const states=[[t('待处理','Pending'),'0',t('队列为空','Queue empty')],[t('下载速率','Download rate'),'—',t('尚无样本','No samples')],[t('远端副本','Remote copies'),t('读取失败','Failed'),t('数据源超时','Source timeout')]];
  return <main className="guide">
    <Head title={t('团队存储','Team storage')} hint={t('6 月 25 日 18:00 更新 · UTC+8','Updated Jun 25 at 18:00 · UTC+8')}/>
    <section className="guide-plot fs-panel">
      <div className="capacity fs-stack">
        <div className="fs-muted">{t('已使用','In use')}</div>
        <div className="fs-number"><strong>768 GB</strong> / 1 TB</div>
        <meter value="768" max="1000" aria-label={t('已用空间','Space used')}/>
        <p>{t('剩余 232 GB','232 GB free')}</p>
        <p className="fs-caption">1 TB = 1,000 GB</p>
        <div className="fs-row"><Folder/>{t('原图 520 GB','Originals 520 GB')}</div>
        <div className="fs-row"><Image/>{t('导出 248 GB','Exports 248 GB')}</div>
      </div>
      <div className="fs-stack">
        <div className="fs-row spread"><h2 className="fs-heading">{t('每日上传量','Daily uploads')}</h2>
          <Choice items={[t('近 7 天','7 days'),t('近 4 周','4 weeks')]} idx={range} change={i=>{change(i);focus(6)}} label={t('时段','Period')}/>
        </div>
        <div role="status" className="fs-number fs-row"><strong>{t('6 月 '+ticks[selected]+' 日','Jun '+ticks[selected])} · {series[selected]} GB</strong>
          {!!selected&&<span className="fs-caption">{t('较上个样本 ','vs prior sample ')}{series[selected]>series[selected-1]?'+':''}{series[selected]-series[selected-1]} GB</span>}
        </div>
        <div className="guide-bars"><div className="guide-axis"><span>60</span><span>30</span><span>0</span></div>
          {series.map((v,i)=><button key={i} aria-label={t('6 月 '+ticks[i]+' 日','Jun '+ticks[i])+', '+v+' GB'} aria-pressed={i===selected} onFocus={()=>focus(i)} onClick={()=>focus(i)} onPointerEnter={()=>focus(i)}>
            <i style={{height:(v/60)*100+'%'}}/><span>{ticks[i]}</span></button>)}
        </div>
        <p className="fs-caption">{range?t('每 4 日取样一次 · 单位 GB','Sampled every 4 days · GB'):t('每日统计 · 单位 GB','Daily totals · GB')}</p>
      </div>
    </section>
    <div className="guide-numbers">{states.map(([label,value,hint])=><div key={label}><span>{label}</span><strong>{value}</strong><span className="fs-caption">{hint}</span></div>)}</div>
  </main>
}

function Icons({en}){
  const t=words(en),[on,toggle]=useState(false),[big,expand]=useState(false),[emo,allow]=useState(false);
  const names=[t('搜索','Search'),t('新建','Add'),t('上传','Upload'),t('下载','Download'),t('历史','History'),t('设置','Settings')];
  return <main className="guide">
    <Head title={t('图标与反馈','Icons & feedback')} hint={t('Lucide 线性图标 · 统一描边，尺寸跟随控件。','Lucide · Consistent strokes, sized to the control.')}/>
    <div className="guide-grid equal">
      <section className="fs-panel fs-stack">
        <h2 className="fs-heading">{t('尺寸与层级','Size & hierarchy')}</h2>
        <div className="icon-line">{[12,14,16,18,20,24,36].map(size=><div key={size}><Layers style={{width:size,height:size}}/><span className="fs-caption">{size}</span></div>)}</div>
        <h2 className="fs-heading">{t('常用动作','Common actions')}</h2>
        <div className="icon-labels">{[Search,Plus,UploadCloud,Download,History,Settings2].map((Icon,i)=><div key={i}><Icon/><span>{names[i]}</span></div>)}</div>
        <Toggle on={emo} change={allow}>{t('个人笔记允许表情','Emoji in personal notes')}</Toggle>
        <p className="fs-row">{emo?<span aria-hidden="true">🌿</span>:<Folder/>}{t('六月的野外记录','June field notes')}</p>
      </section>
      <section className="fs-panel fs-stack">
        <h2 className="fs-heading">{t('即时反馈','Immediate feedback')}</h2>
        <Toggle on={on} change={toggle}>{t('自动同步','Auto sync')}</Toggle>
        <div className="guide-feedback"><div className="state-symbol">{on?<CircleCheck/>:<CloudOff/>}</div><strong aria-live="polite">{on?t('已同步','Synced'):t('仅保存在本机','Saved locally')}</strong>
          <Btn aria-expanded={big} onClick={()=>expand(!big)}><MousePointer2/>{big?t('收起详情','Hide details'):t('展开详情','Show details')}</Btn>
        </div>
        {big&&<div className="guide-detail">{t('保留当前选择和滚动位置。收起后焦点仍在按钮。','Selection is preserved. Focus stays on the button after closing.')}</div>}
        <span className="fs-caption">{t('系统开启减少动态效果时，直接显示最终状态。','Reduced motion shows the final state immediately.')}</span>
      </section>
    </div>
  </main>
}
function Compare({en}){
  const t=words(en),[bad,change]=useState(0),[done,set]=useState(false);
  return <main className="guide">
    <Head title={t('同一任务，两种布局','One task, two layouts')} hint={t('把 3 张照片压缩后下载。先找出第一步。','Compress 3 photos and download them. Find the first step.')}>
      <Choice items={[t('聚焦任务','Focused'),t('常见反例','Cluttered')]} idx={bad} change={i=>{change(i);set(false)}} label={t('对照','Compare')}/>
    </Head>
    {bad?<section className="guide-bad" aria-label={t('反例示意','Counterexample')}>
      <aside>⚡ Photo Pro<p>🏠 {t('首页','Home')}</p><p>📊 {t('统计','Metrics')}</p><p>⚙️ {t('设置','Settings')}</p></aside>
      <div><strong>{t('欢迎来到智能图片中心','Welcome to Photo Pro')}</strong>
        <div>{['3 '+t('文件','files'),'99.8% '+t('可用','uptime'),'2K '+t('访问','visits')].map(s=><span key={s}>{s}</span>)}</div>
        <div>{[t('上传','Upload'),t('分析','Analyze'),t('压缩','Compress'),t('分享','Share')].map(s=><b key={s}>{s}</b>)}</div>
      </div>
    </section>:<section className="fs-panel guide-good">
      <div className="state-symbol">{done?<CircleCheck/>:<FileImage/>}</div>
      <h2 className="fs-heading">{done?t('已节省 4.2 MB','Saved 4.2 MB'):t('3 张照片已就绪','3 photos ready')}</h2>
      <span className="fs-muted">{done?'6.8 MB → 2.6 MB':t('6.8 MB · 保留原图','6.8 MB · Originals kept')}</span>
      <Btn kind="primary" onClick={()=>set(!done)}>{done?<RefreshCw/>:<Download/>}{done?t('重新演示','Replay demo'):t('模拟压缩并下载','Simulate export')}</Btn>
    </section>}
    <div className="guide-note"><ArrowUpRight/><p>{bad?t('访问量和可用率不影响压缩。四个同等醒目的入口让人停下来猜顺序。','Visits and uptime cannot guide compression. Four equal actions hide the order.'):t('先看文件数与总大小，再执行一次主操作。完成后把节省的空间放回同一位置。','Show count and size beside one action. Replace them with the actual savings when done.')}</p></div>
  </main>
}
