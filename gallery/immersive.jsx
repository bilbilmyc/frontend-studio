import {useEffect,useRef,useState} from 'react';
import {Music2, Play, Pause, SkipForward, SkipBack, Plus, Minus, RotateCcw, Check, Compass, Backpack, Mountain, Map, Image, Download, SlidersHorizontal} from 'lucide-react';
import {Art,Button,Seg,useText,photos} from './shared.jsx';

// A short original three-voice sketch. Audio is only created on explicit playback.
function soundtrack(ctx,index){
  const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,rate*24,rate),samples=buffer.getChannelData(0);
  const keys=[[0,7,12,14,16,7,9,4],[0,3,7,10,12,15,7,5],[0,5,9,12,14,9,5,2]][index];
  for(let i=0;i<32;i++){
    const hz=[196,220,164.81][index]*2**(keys[i%8]/12);
    const start=Math.floor(rate*.75*i);
    for(let j=start;j<Math.min(start+rate*3,buffer.length);j++){
      const time=(j-start)/rate,phase=2*Math.PI*hz*time;
      samples[j]+=.09*Math.min(1,time*36)*Math.exp(-2.1*time)*Math.min(1,(samples.length-j)/rate*3)*(Math.sin(phase)+.25*Math.sin(2*phase)+.45*Math.sin(phase/2));
    }
  }
  return buffer;
}
export function Player(){
  const t=useText(),[index,select]=useState(0),[time,seek]=useState(0),[playing,play]=useState(false),[err,error]=useState(false),
    audio=useRef(null),source=useRef(null),tracks=[4,3,5];
  function stop(){
    if(source.current){source.current.onended=null;source.current.stop();source.current.disconnect();source.current=null}
  }
  useEffect(()=>()=>{stop();audio.current?.close()},[]);
  function start(i,at){
    stop();
    try{
      const ctx=audio.current??=new AudioContext();
      ctx.resume().catch(()=>{error(true);play(false)});
      const node=ctx.createBufferSource();
      node.buffer=soundtrack(ctx,i);node.connect(ctx.destination);node.start(0,at);
      node.began=ctx.currentTime-at;
      node.onended=()=>{source.current=null;play(false);seek(0)};
      source.current=node;play(true);
    }catch{error(true);play(false)}
  }
  useEffect(()=>{
    if(!playing)return;
    const clock=setInterval(()=>{if(source.current)seek(Math.min(24,audio.current.currentTime-source.current.began))},150);
    return ()=>clearInterval(clock);
  },[playing]);
  const [recent,record]=useState([]),[tab,switchTab]=useState(0);
  useEffect(()=>{if(playing)record(old=>[index,...old.filter(i=>i!==index)])},[index,playing]);
  const jump=i=>{select(i);seek(0);if(playing)start(i,0)};
  return <main className="player-view fs-stack">
    <header className="between"><strong className="word"><Music2/> Nocturne</strong><small className="fs-muted">{t('山野组曲 · 原创合成音','Field Suite · Synth studies')}</small></header>
    <div className="player-body">
      <article className="fs-stack">
        <div className="album"><Art n={tracks[index]}/><h1 className="fs-display">{t(...photos[tracks[index]])}</h1></div>
        <div className="row"><small>0:{String(Math.floor(time)).padStart(2,'0')}</small>
          <input type="range" aria-label={t('进度','Seek')} min="0" max="24" step=".1" value={time} onChange={e=>{seek(+e.target.value);if(playing)start(index,+e.target.value)}}/><small>0:24</small></div>
        <div className="row controls">
          <Button kind="quiet" aria-label={t('上一首','Previous')} onClick={()=>jump((index+2)%3)}><SkipBack/></Button>
          <Button kind="primary" aria-label={playing?t('暂停','Pause'):t('播放','Play')} onClick={()=>{if(playing){stop();play(false)}else start(index,time>=24?0:time)}}>{playing?<Pause/>:<Play/>}</Button>
          <Button kind="quiet" aria-label={t('下一首','Next')} onClick={()=>jump((index+1)%3)}><SkipForward/></Button>
        </div>
        {err&&<p role="alert">{t('当前浏览器未允许播放音频','Audio is unavailable in this browser.')}</p>}
      </article>
      <aside className="fs-stack"><Seg list={[t('播放列表','Queue'),t('最近播放','Recent')]} value={tab} change={switchTab}/>
        {!!tab&&!recent.length&&<span className="fs-caption">{t('还没有播放记录','No playback history')}</span>}
        {(tab?recent:[0,1,2]).map(i=><button aria-pressed={index===i} key={i} onClick={()=>jump(i)}><Art n={tracks[i]}/><span>{t(...photos[tracks[i]])}</span><small>0:24</small></button>)}</aside>
    </div>
  </main>
}

export function Flow(){
  const t=useText(),[zoom,scale]=useState(1),[nodes,set]=useState([[48,90],[272,202],[510,100]]),
    [picked,pick]=useState(1),[transform,choose]=useState(0),[step,run]=useState(0),[linked,link]=useState(true),drag=useRef(null),canvas=useRef(null);
  const [origin,position]=useState([0,0]),pan=useRef(null),latest=useRef(nodes);
  latest.current=nodes;
  function fit(){
    const {clientWidth:w,clientHeight:h}=canvas.current;
    const x=latest.current.map(n=>n[0]),y=latest.current.map(n=>n[1]);
    const left=Math.min(...x),top=Math.min(...y);
    const width=Math.max(...x)-left+150,height=Math.max(...y)-top+74;
    const k=Math.min(1,(w-34)/width,(h-34)/height);
    scale(k);position([(w-width*k)/2-left*k,(h-height*k)/2-top*k]);
  }
  function magnify(delta){
    const {clientWidth:w,clientHeight:h}=canvas.current;
    const k=Math.min(2.4,Math.max(.12,zoom+delta));
    position(origin.map((v,i)=>{const center=(i?h:w)/2;return center+(v-center)*k/zoom}));
    scale(k);
  }
  useEffect(()=>{
    const observer=new ResizeObserver(fit);
    observer.observe(canvas.current);
    return ()=>observer.disconnect();
  },[]);
  const names=[t('导入图片','Input'),t('调整尺寸','Resize'),t('导出副本','Export')],icons=[Image,SlidersHorizontal,Download],params=[['JPG'],['1280 px','1920 px','2560 px'],['WebP']];
  useEffect(()=>{if(step>0&&step<4){const timer=setTimeout(()=>run(n=>n+1),550);return()=>clearTimeout(timer)}},[step]);
  const move=(i,x,y)=>set(old=>old.map((n,j)=>i===j?[x,y]:n));
  return <main className="flow-view fs-stack">
    <header className="between"><h1 className="fs-title">{t('图片处理流程','Image pipeline')}</h1>
      <div className="row">{[-1,1].map(d=><Button key={d} aria-label={d<0?t('缩小','Zoom out'):t('放大','Zoom in')} onClick={()=>magnify(d*.2)}>{d<0?<Minus/>:<Plus/>}</Button>)}<button title={t("适应画布","Fit canvas")} onClick={fit}>{Math.round(zoom*100)}%</button>
        <Button kind="primary" disabled={!linked||step>0&&step<4} onClick={()=>run(1)}><Play/>{t('模拟运行','Simulate')}</Button></div></header>
    <div className="flow-body">
      <div className="flow-scroll" ref={canvas} tabIndex={0} role="group" aria-label={t('拖动空白处平移，按 Home 适应画布','Drag to pan. Home fits nodes.')}
        style={{backgroundPosition:origin[0]+'px '+origin[1]+'px',backgroundSize:18*zoom+'px '+18*zoom+'px'}}
        onPointerDown={e=>{
          if(e.target.closest('button'))return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pan.current=[e.clientX-origin[0],e.clientY-origin[1]];
        }}
        onLostPointerCapture={()=>pan.current=null}
        onPointerMove={e=>{if(pan.current&&e.currentTarget.hasPointerCapture(e.pointerId))
          position([e.clientX-pan.current[0],e.clientY-pan.current[1]])}}
        onKeyDown={e=>{
          if(e.key==='Home'){e.preventDefault();fit()}
          if(e.target===e.currentTarget&&e.key.startsWith('Arrow')){
            e.preventDefault();position(([x,y])=>[x+32*((e.key==='ArrowLeft')-(e.key==='ArrowRight')),y+32*((e.key==='ArrowUp')-(e.key==='ArrowDown'))]);
          }
        }}>
        <div className="flow-grid" style={{transform:'translate('+origin[0]+'px,'+origin[1]+'px) scale('+zoom+')'}}>
          <svg width="780" height="530" aria-hidden>{nodes.slice(1).map(([x,y],i)=>{
            const [sx,sy]=nodes[i];return <path key={i} d={'M'+(sx+150)+' '+(sy+37)+' C'+(sx+202)+' '+(sy+37)+' '+(x-52)+' '+(y+37)+' '+x+' '+(y+37)} stroke={i&&!linked?'transparent':'var(--fs-primary)'} strokeWidth="2.5" fill="none"/>
          })}</svg>
          {nodes.map(([x,y],i)=>{const Icon=icons[i];return <button key={i} aria-pressed={picked===i} style={{left:x,top:y}}
            onClick={()=>pick(i)} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,x,y];pick(i)}}
            onPointerMove={e=>{if(drag.current&&e.currentTarget.hasPointerCapture(e.pointerId)){const [a,b,l,u]=drag.current;move(i,l+(e.clientX-a)/zoom,u+(e.clientY-b)/zoom)}}}
            onLostPointerCapture={()=>drag.current=null}
            onKeyDown={e=>{if(e.key.startsWith('Arrow')){e.preventDefault();move(i,x+10*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+10*((e.key==='ArrowDown')-(e.key==='ArrowUp')))}}}>
            <Icon/><span>{names[i]}<small>{step>i+1?'✓ ':step===i+1?'··· ':''}{params[i][i===1?transform:0]}</small></span>
          </button>})}
        </div></div>
      <aside className="fs-stack"><strong>{names[picked]}</strong>{picked===1?<select className="fs-field" aria-label={t('宽度','Width')} value={transform} onChange={e=>{choose(+e.target.value);run(0)}}>{params[1].map((v,i)=><option key={i} value={i}>{v}</option>)}</select>:<p>{params[picked][0]}</p>}
        <Button onClick={()=>{link(!linked);run(0)}}>{linked?t('断开输出','Unlink output'):t('连接输出','Link output')}</Button>
        <p role="status">{!linked?t('请先连接输出','Connect the output first'):step===4?t('模拟完成','Simulation complete'):step?names[step-1]:t('拖动节点或空白处。点缩放百分比查看全图。','Drag a node or pan the canvas. Click the scale to fit.')}</p>
      </aside></div>
  </main>
}

export function Expedition(){
  const t=useText(),[stage,advance]=useState(0),[bag,open]=useState(false),[supplies,use]=useState(2);
  const places=[3,6,4,5],names=[t('穿越松林','Cross the pines'),t('拜访小屋','Visit the cabin'),t('翻过山脊','Cross the ridge'),t('抵达海湾','Reach the bay')];
  return <main className="quest-view fs-stack">
    <header className="between"><strong className="word"><Compass/>{t('山海小队','Summit Club')}</strong>
      <Button aria-pressed={bag} onClick={()=>open(!bag)}><Backpack/>{t('背包','Pack')} · {supplies}</Button></header>
    <div className="quest-body"><div className="album"><Art n={places[stage]}/><h1 className="fs-display">{names[stage]}</h1></div>
      <aside className="fs-stack"><b className="word">{bag?<Backpack/>:<Map/>}{bag?t('物资','Supplies'):t('探索路线','Trail')}</b>
        {bag?<><p>{t('野餐包','Trail meals')} × {supplies}</p><Button onClick={()=>{use(3);open(false)}}>{t('补满物资','Refill pack')}</Button></>:<>
          {names.map((name,i)=><span key={i} className="row" aria-current={i===stage?'step':undefined}>{i<stage?<Check/>:<Mountain/>}{name}</span>)}
          {stage===3?<Button kind="primary" onClick={()=>{advance(0);use(2)}}><RotateCcw/>{t('再次出发','Restart')}</Button>:
            <Button kind="primary" onClick={()=>{if(!supplies)open(true);else{use(supplies-1);advance(stage+1)}}}>{supplies?t('前进 · 消耗 1 份','Hike · 1 meal'):t('补给','Restock')}</Button>}</>}
      </aside>
    </div>
  </main>
}
