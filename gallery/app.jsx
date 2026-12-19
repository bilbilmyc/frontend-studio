import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  Check,ChevronDown,Columns2,Copy,Maximize2,Minimize2,Monitor,Moon,Sun,
  Rows3,WandSparkles,Search
} from 'lucide-react';
import {LabMark} from './marks.tsx';
import {guides} from './guide.jsx';
import {Labels,Modal,useText,Art} from './shared.jsx';
import {cases} from './products.jsx';
import {patterns} from './patterns.jsx';
import catalog from '../skills/frontend-studio/assets/catalog.json';

const {styles,densities,effects}=catalog;
const presets=styles.map(row=>row[0]);
const themes=JSON.parse(document.getElementById('styles').textContent);
const groups=[cases,patterns,guides],all=groups.flat();
const titles=[['产品','Products'],['页面','Pages'],['手册','Guides']];
const modes=[['default','预设外观','Default'],['light','浅色','Light'],['dark','深色','Dark'],['system','跟随系统','System']];
const query=new URLSearchParams(location.search),savedKey='frontend-studio.gallery.v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(savedKey))||{}}catch{}
const preference=k=>query.get(k)??saved?.[k];
const choice=(opts,value)=>opts.find(o=>o[0]===value)||opts[0];
function options(suffix=''){
  return {
    style:presets.indexOf(preference('preset'+suffix)),
    density:choice(densities,preference('density'+suffix))[0],
    effect:choice(effects,preference('effect'+suffix))[0],
    theme:choice(modes,preference('theme'+suffix))[0]
  }
}
function Select({value,rows,change,icon:Icon,label,cls}){
  const t=useText();
  return <label className={'tune '+cls} title={label}><Icon/><span>{t(...choice(rows,value).slice(1))}</span><ChevronDown/>
    <select aria-label={label} value={value} onChange={e=>change(e.target.value)}>
      {rows.map(([id,z,en])=><option key={id} value={id}>{t(z,en)}</option>)}
    </select>
  </label>
}
function Picker({selected,change,exit}){
  const t=useText();
  return <Modal title={t('选择视觉风格','Visual style')} exit={exit}>
    <div className="style-tabs">{styles.map(([id,z,en,hex,hint,eng],i)=>
      <button key={id} data-pick={id} aria-pressed={i===selected} onClick={()=>{change(i);exit()}}>
        <i className="sample" style={{'--swatch':'#'+hex}}><span>Aa</span></i>
        <span><b>{t(z,en)}</b><small>{t(hint,eng)}</small></span>{selected===i&&<Check/>}
      </button>)}</div>
  </Modal>
}
function Example({effect}){
  const t=useText();
  const description={
    bento:t('主次内容分配','Group related content'),depth:t('立体层次','Depth and lighting'),
    liquid:t('高光与折射感','Gloss and refraction'),glass:t('透出背景层次','Frosted layers'),
    parallax:t('滚动或移动指针','Scroll or move the pointer'),micro:t('悬停、按下或聚焦','Hover, press or focus')
  }[effect];
  const [on,toggle]=useState(false);
  return description&&<div className="effect-example">
    <span className="fs-caption">{description}</span>
    {effect==='bento'?<div className="fs-bento"><b>A</b><b>B</b><b>C</b></div>:
      effect==='depth'?<div className="cube"><i/><i/><i/></div>:
      effect==='micro'?<button className="fs-button" aria-pressed={on} onClick={()=>toggle(!on)}>{on?<Check/>:null}{on?t('已收藏','Saved'):t('收藏','Save')}</button>:
      <div className="mat"><Art n={6}/>{effect!=='parallax'&&<b className="fs-glass">Aa</b>}</div>}
  </div>
}
function Preview({scene,config,side,split,en,edit,choose,other,chooseOther}){
  const t=useText(),root=useRef(null),[id,,, ,rec,Scene]=scene;
  const token=config.style<0?rec:config.style;
  const {density,effect,theme}=config;
  const entry=styles[token];
  const isB=side===1;
  useLayoutEffect(()=>{
    if(isB)return;
    document.getElementById('preset').textContent=themes[token];
    const el=document.documentElement;
    el.lang=en?'en':'zh-CN';
    Object.assign(el.dataset,{scene:id,preset:entry[0],theme});
  },[id,en,token,theme,isB]);
  useEffect(()=>{
    const el=root.current;
    if(!['spotlight','parallax'].includes(effect))return;
    const update=e=>{
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
      const box=el.getBoundingClientRect();
      const y=e.type==='pointermove'?e.clientY-box.top:innerHeight/2-box.top;
      el.style.setProperty('--spot-x',e.type==='pointermove'?e.clientX-box.left+'px':'50%');
      el.style.setProperty('--spot-y',y+'px');
      el.style.setProperty('--parallax-y',Math.max(-1,Math.min(1,y/box.height*2-1))*4+'%');
    };
    el.addEventListener('pointermove',update);window.addEventListener('scroll',update,{passive:true});
    return ()=>{el.removeEventListener('pointermove',update);window.removeEventListener('scroll',update)};
  },[effect]);
  return <div className={'pane '+(isB?'secondary':'first')} data-theme={theme}>
    {isB&&<style>{themes[token].replaceAll(':root','.secondary')}</style>}
    {split&&<div className="pane-tools">
      <button className="pane-bar" aria-pressed={edit} onClick={choose}>
        <b>{isB?'B':'A'}</b>{t(entry[1],entry[2])}<span>{t(...choice(densities,density).slice(1))} · {t(...choice(effects,effect).slice(1))}</span>
      </button>
      {isB&&<label className="pane-source">
        <span>{other?t(scene[1],scene[2]):t('同 A 布局','Match A')}</span><ChevronDown/>
        <select aria-label={t('B 栏布局','Pane B layout')} value={other} onChange={e=>{chooseOther(e.target.value);choose()}}>
          <option value="">{t('跟随 A 栏布局','Match pane A')}</option>
          {groups.map((rows,i)=><optgroup key={i} label={t(...titles[i])}>{rows.map(([k,z,e])=><option key={k} value={k}>{t(z,e)}</option>)}</optgroup>)}
        </select>
      </label>}
    </div>}
    <div ref={root} className="fs-app demo" data-look={entry[0]} data-density={density} data-effect={effect}>
      <Example key={effect} effect={effect}/>
      <Scene key={id} en={en} prefix={isB?'second-':''} spec={scene[6]}/>
    </div>
  </div>
}
function App(){
  const [id,move]=useState(all.find(row=>row[0]===preference('scene'))?.[0]||'company');
  const [configs,set]=useState(()=>[options(),{...options('B'),style:preference('presetB')==='auto'?-1:presets.includes(preference('presetB'))?presets.indexOf(preference('presetB')):9}]);
  const [en,language]=useState(preference('lang')==='en'),[full,focus]=useState(query.get('view')==='clean');
  const [split,compare]=useState(preference('split')==='1'),[side,activate]=useState(0);
  const [clip,copy]=useState(''),[picker,pick]=useState(false),[search,find]=useState('');
  const scene=all.find(r=>r[0]===id),group=groups.findIndex(rows=>rows.includes(scene));
  const [tab,changeTab]=useState(group),[recent,remember]=useState(groups.map((g,i)=>i===group?id:g[0][0]));
  const [other,chooseOther]=useState(()=>all.find(r=>r[0]===preference('sceneB'))?.[0]||'');
  const right=all.find(r=>r[0]===other)||scene,activeScene=side?right:scene;
  const cfg=configs[side],selected=cfg.style<0?activeScene[4]:cfg.style;
  const t=(zh,eng)=>en?eng:zh,entry=styles[selected];
  const update=next=>set(prev=>prev.map((v,i)=>i===side?{...v,...next}:v));
  const visit=(key,cat=tab)=>{
    if(other)activate(0);move(key);changeTab(cat);remember(recent.map((v,i)=>i===cat?key:v));find('');
  };
  const switchSplit=()=>{
    if(!split&&configs[1].style===selected)set([configs[0],{...configs[1],style:(selected+1)%styles.length}]);
    activate(0);compare(!split);
  };
  useEffect(()=>{
    const key=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))focus(false)};
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  },[]);
  useEffect(()=>{
    window.scrollTo(0,0);copy('');
    document.querySelector('.scene-buttons [aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  },[id,full]);
  useEffect(()=>{
    if(!query.size)try{
      const record={scene:id,sceneB:other,lang:en?'en':'zh-CN',split:split?'1':'0'};
      configs.forEach(({style,theme,density,effect},i)=>{
        const k=i?'B':'';
        Object.assign(record,{['preset'+k]:presets[style]??'auto',['theme'+k]:theme,['density'+k]:density,['effect'+k]:effect});
      });
      localStorage.setItem(savedKey,JSON.stringify(record));
    }catch{}
  },[id,configs,en,split,other]);
  function describe(){
    const names=[activeScene,entry,choice(modes,cfg.theme),choice(densities,cfg.density),choice(effects,cfg.effect)].map(r=>t(r[1],r[2]));
    const [layout,style,theme,density,fx]=names;
    copy('$frontend-studio '+t('参考「'+layout+'」与「'+style+'」风格（'+entry[0]+'）。外观用'+theme+'，密度选'+density+'，效果选'+fx+'。界面语言为中文。按实际任务调整，先问关键需求。','Use '+layout+' and the '+style+' preset ('+entry[0]+'). Appearance '+theme+', density '+density+', effect '+fx+'. Use English. Adapt to my workflow and ask about key requirements first.'));
  }
  const category=groups[tab],list=category.filter(r=>(r[1]+r[2]+r[6]?.group).toLowerCase().includes(search.toLowerCase()));
  return <Labels.Provider value={en}>
    <div className={'gallery-shell'+(full?' clean':'')+(split?' dual':'')}>
      {!full&&<header className="top">
        <div className="logo"><LabMark/>Frontend Studio</div>
        <div className="tuning">
          <button className="palette" aria-haspopup="dialog" onClick={()=>pick(true)}><i style={{background:'#'+entry[3]}}/>{t(entry[1],entry[2])}<ChevronDown/></button>
          <Select cls="density" rows={densities} value={cfg.density} change={density=>update({density})} icon={Rows3} label={t('信息密度','Density')}/>
          <Select cls="effects" rows={effects} value={cfg.effect} change={effect=>update({effect})} icon={WandSparkles} label={t('附加效果','Effects')}/>
        </div>
        <div className="top-actions">
          <Select cls="mode" rows={modes} value={cfg.theme} change={theme=>update({theme})} icon={cfg.theme==='dark'?Moon:cfg.theme==='light'?Sun:Monitor} label={t('外观','Appearance')}/>
          <button className="language" aria-label={t('Switch to English','切换至中文')} onClick={()=>language(!en)}>{t('EN','中')}</button>
          <button aria-label={t('隐藏切换栏','Hide controls')} onClick={()=>focus(true)}><Maximize2/></button>
          <button className="pair" aria-pressed={split} aria-label={t('并排对比','Compare')} onClick={switchSplit}><Columns2/><span>{t('并排对比','Compare')}</span></button>
        </div>
      </header>}
      {!full&&<aside className="scene-nav">
        <div className="categories">{titles.map(([z,e],i)=><button key={i} aria-pressed={tab===i} onClick={()=>visit(recent[i],i)}>{t(z,e)}</button>)}</div>
        <label className="filter"><Search/><input value={search} aria-label={t('筛选','Filter')} placeholder={[t('查找产品形态','Find a product'),t('查找页面模式','Find a page'),t('查找手册','Find a guide')][tab]} onChange={e=>find(e.target.value)}/><small>{list.length}</small></label>
        <div className="scene-buttons" key={tab}>
          {list.map(([key,zh,eng,Icon,,,spec],i)=><div key={key}>
            {spec&&spec.group!==list[i-1]?.[6]?.group&&<small>{t(...spec.group)}</small>}
            <button aria-pressed={key===id} data-id={key} onClick={()=>visit(key)}><Icon/>{t(zh,eng)}</button>
          </div>)}
          {!list.length&&<button onClick={()=>find('')}>{t('清除筛选','Clear filter')}</button>}
        </div>
        <label className="scene-select"><span>{t(scene[1],scene[2])}</span><ChevronDown/>
          <select aria-label={t('选择示例','Choose example')} value={id} onChange={e=>visit(e.target.value,groups.findIndex(g=>g.some(r=>r[0]===e.target.value)))}>
            {groups.map((rows,i)=><optgroup key={i} label={t(...titles[i])}>{rows.map(([k,z,e])=><option key={k} value={k}>{t(z,e)}</option>)}</optgroup>)}
          </select>
        </label>
        <button className="follow" aria-pressed={cfg.style<0} onClick={()=>update({style:cfg.style<0?selected:-1})}>{t('跟随推荐风格','Auto style')}<span/></button>
        <button className="copy" aria-label={t('复制设计选择','Copy selection')} onClick={describe}><Copy/>{t('复制设计选择','Copy selection')}{split?' '+(side?'B':'A'):''}</button>
        <p>{t('本地交互示例 · 模拟数据','Interactive samples · Demo data')}</p>
      </aside>}
      <div className="panes">
        {configs.slice(0,split?2:1).map((c,i)=><Preview key={i} scene={i?right:scene} other={other} chooseOther={chooseOther} config={c} en={en} side={i} edit={side===i} split={split} choose={()=>activate(i)}/>)}
      </div>
      {full&&<button className="leave" aria-label={t('返回图库','Return to gallery')} onClick={()=>focus(false)}><Minimize2/></button>}
      <div className="fs-app ui-modal">
        {picker&&<Picker selected={selected} change={style=>update({style})} exit={()=>pick(false)}/>}
        {!!clip&&<CopyDialog text={clip} exit={()=>copy('')}/>}
      </div>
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
