import rows from '../skills/frontend-studio/assets/patterns.json';
import {
  Fingerprint,User,Settings,CreditCard,Search,Folder,Mail,Sparkles,CloudOff,
  Download,Check,ArrowLeft,ArrowRight,X,ChevronRight,RefreshCw
} from 'lucide-react';
import {useState,useEffect} from 'react';
import {Button,Seg,Art,useText} from './shared.jsx';
const groups=[...new Set(rows.map(r=>r[3][0]))];
const icons=[Fingerprint,User,Settings,CreditCard,Search,Folder,Mail,Sparkles,CloudOff,Download];
const recommended=[7,0,7,6,1,8,2,10,3,7];
export const patterns=rows.map(([key,z,en,group,hint,english])=>{
  const i=groups.indexOf(group[0]);
  return ['page-'+key,z,en,icons[i],recommended[i],Pattern,{key,z,en,group,hint,english,Icon:icons[i]}];
});

function Pattern({spec}){
  const {key,z,en,group,hint,english,Icon}=spec,t=useText(),[result,done]=useState(),[serial,restart]=useState(0);
  const Screen=[Identity,Account,Preferences,Billing,Lookup,Files,Messages,Onboarding,Recovery,Updates][groups.indexOf(group[0])];
  return <main className={'pattern-view fs-stack pattern-'+key}>
    <div className="between"><strong className="word"><Icon/>{t(...group)}</strong><Button kind="quiet" onClick={()=>{done(null);restart(n=>n+1)}}><RefreshCw/>{t('重置','Reset')}</Button></div>
    <section className="fs-panel fs-stack">
      <h1 className="fs-title">{t(z,en)}</h1><p className="fs-muted">{t(hint,english)}</p>
      {result?<div className="fs-stack" role="status"><b className="fs-state" data-state="success"><Check/> {t(...result)}</b><Button onClick={()=>done(null)}>{t('返回示例','Return')}</Button></div>:
        <Screen key={serial} id={key} done={(zh,eng)=>done([zh,eng])}/>}
    </section>
    <p className="fs-caption">{t('离线模拟 · 请使用虚构资料，不会向外发送数据。','Offline demo · Use fictional details. No data is sent.')}</p>
  </main>
}
function Field({label,...opts}){
  return <label>{label}<input className="fs-field" {...opts}/></label>
}
function Action(props){return <Button kind="primary" {...props}/>}
function Switches({labels}){
  const [bits,set]=useState([true,false,true]);
  return labels.map((s,i)=><div key={i} className="between item"><span>{s}</span>
    <button role="switch" aria-label={s} aria-checked={bits[i]} className="fs-toggle" onClick={()=>set(bits.map((b,j)=>j===i?!b:b))}/></div>)
}
function Identity({id,done}){
  const t=useText(),[seconds,tick]=useState(0),[code,change]=useState(''),[bad,fail]=useState(false),[provider,set]=useState('');
  useEffect(()=>{if(seconds){const timer=setTimeout(()=>tick(seconds-1),1000);return()=>clearTimeout(timer)}},[seconds]);
  if(id==='oauth')return provider?<><p>{provider} · {t('允许读取公开昵称与头像？','Allow access to your public name and avatar?')}</p>
    <div className="fs-row"><Button onClick={()=>set('')}>{t('取消','Cancel')}</Button><Action onClick={()=>done('已模拟授权','Demo access granted')}>{t('允许','Allow')}</Action></div></>:
    ['GitHub','Google'].map(p=><Button key={p} onClick={()=>set(p)}>{p}<ArrowRight/></Button>);
  if(id==='code')return <><Field label={t('演示码 123456','Demo code 123456')} inputMode="numeric" autoComplete="off" value={code} onChange={e=>{change(e.target.value.replace(/\D/g,'').slice(0,6));fail(false)}}/>
    {bad&&<span role="alert">{t('验证码不匹配','Incorrect code')}</span>}
    <div className="between"><Button disabled={seconds>0} onClick={()=>{tick(30);fail(false)}}>{seconds?seconds+' s':t('重发','Resend')}</Button><Action disabled={code.length<6} onClick={()=>code==='123456'?done('验证通过','Verified'):fail(true)}>{t('验证','Verify')}</Action></div></>;
  const reset=id==='reset',register=id==='signup';
  return <form className="fs-stack" autoComplete="off" onSubmit={e=>{e.preventDefault();if(reset)done('若账号存在，将收到重置链接（模拟）','If the account exists a reset link will arrive (demo)');
    else if(register)done('已建立演示账号','Demo account created');else done('已进入演示工作区','Demo workspace opened')}}>
    {register&&<Field label={t('昵称','Name')} required/>}
    <Field label={t('示例邮箱','Sample email')} type="email" placeholder="name@example.com" required/>
    {!reset&&<Field label={t('演示密码 · 至少 8 位','Demo password · 8+ characters')} type="password" autoComplete="new-password" required minLength={8}/>}
    {register&&<label><input type="checkbox" required/> {t('我接受演示条款','Accept sample terms')}</label>}
    <Action>{reset?t('发送重置链接','Send reset link'):register?t('创建账号','Create account'):t('进入工作区','Open workspace')}</Action>
  </form>
}
function Account({id,done}){
  const t=useText(),[pending,ask]=useState(false),[other,remove]=useState(true);
  if(id==='profile')return <form className="fs-stack" onSubmit={e=>{e.preventDefault();done('已保存公开资料','Profile saved')}}>
    <Field required label={t('公开昵称','Public name')} defaultValue="Lin"/><Field label={t('简介','Bio')} defaultValue={t('旅行摄影师','Travel photographer')}/>
    <div className="between"><Button type="reset">{t('还原','Revert')}</Button><Action>{t('保存','Save')}</Action></div></form>;
  if(id==='security')return <><div className="between">m•••@example.com <Check/></div><Switches labels={[t('登录提醒','Sign-in alerts')]}/>
    <Button onClick={()=>ask(!pending)}>{t('添加验证方式','Add verification method')}</Button>
    {pending&&<Action onClick={()=>done('已添加演示验证器','Demo authenticator added')}>{t('确认添加验证器','Confirm authenticator')}</Action>}</>;
  return <><div className="between item"><b>Windows · Edge</b><span>{t('当前设备','This device')}</span></div>
    {other&&<div className="between item"><span>Android · 09:32 UTC</span>
      <Button onClick={()=>ask(!pending)}>{id==='devices'?t('退出','Sign out'):t('查看活动','Inspect')}</Button></div>}
    {pending&&<><p>{t('结束 Android 上的会话？本机不受影响。','End the Android session? This device will stay signed in.')}</p>
      <div className="between"><Button onClick={()=>ask(false)}>{t('取消','Cancel')}</Button><Action onClick={()=>{ask(false);remove(false)}}>{t('确认退出','Confirm sign-out')}</Action></div></>}
    {!other&&<span role="status">{t('其他会话已结束','Other session ended')}</span>}</>
}
function Preferences({id,done}){
  const t=useText(),[choice,set]=useState(0),[shortcut,assign]=useState('Ctrl + K'),[address,edit]=useState('https://demo.example'),[bad,fail]=useState(false);
  if(id==='general')return <Switches labels={[t('启动时恢复窗口','Restore windows on startup'),t('关闭窗口时转入后台','Keep running when closed'),t('导出完成时通知','Notify after export')]}/>;
  if(id==='appearance')return <><Seg list={[t('浅色','Light'),t('深色','Dark'),t('跟随系统','System')]} value={choice} change={set}/>
    <div className="appearance-sample fs-stack" data-mode={choice}><b>{t('我的工作区','My workspace')}</b><span>Workspace / Field Notes</span></div>
    <Button onClick={()=>set(0)}>{t('恢复默认','Restore default')}</Button></>;
  if(id==='shortcuts')return <><div className="between item"><span>{t('保存','Save')}</span><kbd>Ctrl + S</kbd></div>
    <Field label={t('命令面板','Command menu')} value={shortcut} onChange={e=>assign(e.target.value)}/>
    {shortcut.replaceAll(' ','').toLowerCase()==='ctrl+s'?<span role="alert">{t('与保存冲突','Conflicts with Save')}</span>:<Action disabled={!shortcut.trim()} onClick={()=>done('快捷键已保存','Shortcut saved')}>{t('保存','Save')}</Action>}
    <Button onClick={()=>assign('Ctrl + K')}>{t('恢复默认','Restore defaults')}</Button></>;
  return <><Field label={t('服务地址 · 演示使用 https://demo.example','Endpoint · use https://demo.example')} value={address} onChange={e=>edit(e.target.value)}/>
    <Field label={t('测试密钥 · 仅填虚构值','Sample key · fake values only')} autoComplete="new-password" type="password"/>
    {bad&&<span role="alert">{t('演示地址不匹配，请检查地址。','Sample endpoint does not match.')}</span>}
    <Action onClick={()=>address==='https://demo.example'?done('模拟连接正常','Simulated connection successful'):fail(true)}>{t('测试连接','Test connection')}</Action></>
}
function TextFile({value,name,children}){
  return <a className="fs-button" href={'data:text/plain;charset=utf-8,'+encodeURIComponent(value)} download={name}><Download/>{children}</a>
}
function Billing({id,done}){
  const t=useText(),[selected,choose]=useState(0),[pending,change]=useState(false);
  if(id==='usage')return <><b className="fs-title">72 GB / 100 GB</b><progress value="72" max="100"/>
    <Button onClick={()=>change(!pending)} aria-expanded={pending}>{t('查看分项','Breakdown')}</Button>
    {pending&&<p>{t('照片 48 GB · 视频 24 GB','Photos 48 GB · Video 24 GB')}</p>}</>;
  if(id==='invoices')return ['09','08','07'].map(m=><div className="between item" key={m}><span>2026 / {m} · ¥69</span>
    <TextFile value={'DEMO | 2026-'+m+' | CNY 69'} name={'demo-'+m+'.txt'}>{t('账单','Invoice')}</TextFile></div>);
  if(id==='subscription')return <><p>Studio · 1 TB · ¥69 / {t('月','month')}</p><b>{pending?t('期末将转为免费版','Downgrade scheduled'):t('10 月 1 日续订','Renews Oct 1')}</b>
    <Button onClick={()=>change(!pending)}>{pending?t('撤销变更','Undo change'):t('期末改为免费版','Downgrade at renewal')}</Button></>;
  const plans=id==='pricing';
  return <>{!plans&&<b className="fs-heading">Studio · 1 TB · ¥69</b>}
    {(plans?['Free · 10 GB · ¥0','Studio · 1 TB · ¥69']:[t('演示余额','Sample balance'),t('演示银行卡','Sample card')]).map((s,i)=>
      <Button key={i} aria-pressed={selected===i} onClick={()=>choose(i)}>{s}{plans?' / '+t('月','month'):''}{selected===i&&<Check/>}</Button>)}
    <Action onClick={()=>plans?done('已选择 '+['Free','Studio'][selected],'Selected '+['Free','Studio'][selected]):done('演示完成，没有真实扣费','Demo complete. No charge made.')}>{plans?t('选择此方案','Select plan'):t('模拟支付 ¥69','Simulate ¥69 payment')}</Action></>
}
function Lookup({id}){
  const t=useText(),[q,search]=useState(''),[filter,set]=useState(0),[selected,pick]=useState(0),[active,open]=useState('');
  const actions=id==='commands';
  const rows=actions?[t('打开文件','Open file')+' · Ctrl O',t('新建项目','New project')+' · Ctrl N',t('导出','Export')+' · Ctrl E']:['Dolomites.jpg','Pine House.jpg','Dolomites.mp4','Notes.txt'];
  const results=rows.filter(r=>r.toLowerCase().includes(q.trim().toLowerCase())&&(!filter||r.endsWith(['','.jpg','.mp4'][filter])));
  const clear=()=>{pick(0);search('');set(0);open('')};
  return <><Field label={actions?t('命令','Action'):t('关键字','Keyword')} type="search" value={q} placeholder={actions?'Ctrl':'Dolomites'} onChange={e=>{pick(0);search(e.target.value);open('')}}
    onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();clear()}
      if(!results.length)return;
      if(e.key==='Enter')open(results[selected]);
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();pick((selected+(e.key==='ArrowUp'?-1:1)+results.length)%results.length)}}}/>
    {id==='filters'&&<Seg list={[t('全部','All'),'JPG','MP4']} value={filter} change={n=>{pick(0);set(n);open('')}}/>}
    <div className="between"><b>{t('结果','Results')} · {results.length}</b><Button kind="quiet" onClick={clear}>{t('清除','Clear')}</Button></div>
    {results.map((r,i)=><Button kind="quiet" key={r} aria-pressed={selected===i} onClick={()=>{open(r);pick(i)}}>{r}<ChevronRight/></Button>)}
    {active&&<p role="status">{t('已选择','Selected')} · {active}</p>}</>
}

function Files({id,done}){
  const t=useText(),[names,set]=useState([]),[retry,finish]=useState(false),[days,choose]=useState(0);
  if(id==='share')return <><b>Field Notes.pdf</b>
    <Seg list={['1 '+t('天','day'),'7 '+t('天','days'),'30 '+t('天','days')]} value={days} change={i=>{choose(i);finish(false)}}/>
    <span>{t('持有链接的人可预览','Anyone with the link can preview')}</span>
    {retry&&<code>https://share.example/demo-{[1,7,30][days]}</code>}
    <Action onClick={()=>finish(!retry)}>{retry?t('撤销链接','Revoke link'):t('生成演示链接','Create demo link')}</Action></>;
  if(id==='download')return <div className="between item"><span>sample.txt · 15 B</span><TextFile name="sample.txt" value="Frontend Studio">{t('保存','Save')}</TextFile></div>;
  if(id==='trash')return <><span>Dolomites.jpg · /Photos</span><Action onClick={()=>done('已还原至 /Photos','Restored to /Photos')}>{t('还原','Restore')}</Action></>;
  if(id==='transfers')return <>{['Pine.jpg','Trail.jpg','Sunset.jpg'].map((n,i)=><div className="between item" key={n}><b>{n}</b>{i!==1||retry?<Check/>:
    <Button onClick={()=>finish(true)}>{t('超时 · 重试','Timed out · Retry')}</Button>}</div>)}</>;
  return <><label className="fs-drop">{t('选取文件 · 只读取文件名和大小','Choose files · names and sizes only')}
    <input type="file" multiple onChange={e=>{set([...e.target.files].map(f=>({name:f.name,size:f.size})));e.target.value=''}}/></label>
    {names.map(({name,size},i)=><div className="between" key={i}><span>{name} · {size?Math.ceil(size/1024)+' KiB':t('空文件','Empty file')}</span><Button aria-label={t('移除','Remove')} onClick={()=>set(names.filter((_,j)=>i!==j))}><X/></Button></div>)}
    <Action disabled={!names.length||names.some(f=>!f.size)} onClick={()=>done('已模拟处理 '+names.length+' 个文件','Processed '+names.length+' demo files')}>{id==='upload'?t('模拟上传','Simulate upload'):t('导入示例','Import sample')}</Action></>
}
function Messages({id}){
  const t=useText(),[read,mark]=useState([]),[active,pick]=useState(null),[draft,set]=useState({}),[sent,send]=useState({});
  const list=[t('Lin 邀请你查看画册','Lin shared a collection'),t('Kai 已交付视频','Kai delivered a video')];
  if(id==='alerts')return <Switches labels={[t('站内消息','In-app messages'),t('每周邮件','Weekly email'),t('任务完成提示','Task alerts')]}/>;
  return <>{list.map((msg,i)=>id==='unread'&&read.includes(i)?null:<button className="between item" key={i} aria-pressed={active===i}
    onClick={()=>{pick(i);mark([...new Set([...read,i])])}}>{msg}{read.includes(i)?<Check/>:<b>●</b>}</button>)}
    {id==='unread'?<Action onClick={()=>mark(read.length===2?[]:[0,1])}>{read.length===2?t('还原未读','Restore unread'):t('全部标为已读','Mark all read')}</Action>:
      active!==null&&<><p>{active?'Sunset.mp4 · 26 MB':'Dolomites · 12 JPG'}</p>
      {id==='inbox'&&<><p>{sent[active]}</p><Field label={t('回复','Reply')} value={draft[active]||''} onChange={e=>set({...draft,[active]:e.target.value})}/>
        <Action disabled={!draft[active]?.trim()} onClick={()=>{send({...sent,[active]:draft[active]});set({...draft,[active]:''})}}>{t('模拟发送','Simulate reply')}</Action></>}</>}</>
}
function Onboarding({id,done}){
  const t=useText(),[step,go]=useState(0),[name,set]=useState(''),[sample,choose]=useState(0);
  if(id==='import')return <Files id={id} done={done}/>;
  if(id==='welcome')return <><Art n={6}/><Seg list={[t('使用示例','Load sample'),t('空白项目','Blank project')]} value={sample} change={choose}/>
    <Action onClick={()=>sample?done('已创建空白项目','Blank project created'):done('已载入山间小屋','Alpine cabin loaded')}>{t('开始','Get started')}</Action></>;
  const tour=id==='tour',max=tour?2:1;
  return <><small>{step+1} / {max+1}</small>
    {tour?<><Art n={[6,3,5][step]}/><b>{t(['选择作品','调整画面','导出成片'][step],['Select a project','Adjust the picture','Export the film'][step])}</b></>:
      !step?<Field label={t('工作区名称','Workspace name')} value={name} onChange={e=>set(e.target.value)}/>:<b>{t('创建工作区','Create workspace')} · {name}</b>}
    <div className="between"><Button disabled={!step} onClick={()=>go(step-1)}><ArrowLeft/>{t('上一步','Back')}</Button>
      <Action disabled={!tour&&!name.trim()} onClick={()=>step<max?go(step+1):done('准备就绪','Ready')}>{step===max?t('完成','Finish'):t('下一步','Next')}<ArrowRight/></Action></div>
    {tour&&<Button kind="quiet" onClick={()=>done('已跳过，可重新开始','Skipped. Restart any time.')}>{t('跳过','Skip')}</Button>}</>
}
function Recovery({id,done}){
  const t=useText();
  const [action,result]={
    missing:[['返回作品库','Open library'],['已返回作品库','Library opened']],
    denied:[['申请权限','Request access'],['申请已记录（演示）','Request recorded (demo)']],
    server:[['重试','Retry'],['请求已恢复','Request recovered']],
    offline:[['重新连接','Reconnect'],['已连接，草稿仍未提交','Online. Draft still unsent.']],
    maintenance:[['查看服务状态','Service status'],['仍在维护中，请稍后重试','Still under maintenance. Try again later.']]
  }[id];
  return <><code>{({missing:'/gallery/2025',denied:'demo@example.com',server:'REF-704B',offline:'Sync · 09:45 UTC',maintenance:'09:45 UTC'})[id]}</code>
    <Action onClick={()=>done(...result)}>{t(...action)}</Action></>
}
function Updates({id,done}){
  const t=useText(),[idx,set]=useState(0),[running,toggle]=useState(false);
  useEffect(()=>{if(running&&idx<100){const timer=setTimeout(()=>set(idx+2),120);return()=>clearTimeout(timer)}},[running,idx]);
  if(id==='changelog')return <><Seg list={['2.0','1.4']} value={idx} change={set}/>
    <p>{idx?t('下载进度、断线重试和安装包缓存。','Download progress, retries and package cache.'):t('新增十套风格与十种产品形态。','Ten more styles and ten more products.')}</p></>;
  if(id==='progress')return <><progress value={idx} max="100"/><b>{idx} / 100 MB</b>
    <Action onClick={()=>{if(idx===100){set(0);toggle(false)}else toggle(!running)}}>{idx===100?t('重新演示','Replay'):running?t('暂停','Pause'):idx?t('继续','Resume'):t('开始','Start')}</Action></>;
  return <>{id==='restart'?<label><input type="checkbox" checked={!!idx} onChange={e=>set(+e.target.checked)}/> {t('已保存进行中的工作','My work is saved')}</label>:
    <p>{t('16 套视觉风格，保留现有个人设置。','16 visual styles. Existing preferences are kept.')}</p>}
    <div className="between"><Button onClick={()=>done('已延后','Deferred')}>{t('稍后','Later')}</Button>
      <Action disabled={id==='restart'&&!idx} onClick={()=>done('演示完成，未更改设备','Simulation finished. Device unchanged.')}>{id==='restart'?t('模拟重启','Simulate restart'):t('预览更新','Preview update')}</Action>
    </div></>
}
