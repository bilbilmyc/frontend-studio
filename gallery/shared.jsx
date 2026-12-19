import {createContext,useContext,useEffect,useRef} from 'react';
import {Minus,Plus,X} from 'lucide-react';

const [sheet, panorama, pine] = JSON.parse(document.getElementById('images').textContent).map(s=>s.startsWith('./')?s:'data:image/png;base64,'+s);
document.getElementById('images').remove();
export const Labels=createContext(false);
export function useText(){const en=useContext(Labels);return (zh,english)=>en?english:zh}
export const photos=[
  ['松间宅','House in the pines'],['弧光台灯','Halo lamp'],['黑沙滩','Black sand'],['林中漫步','Forest trail'],
  ['雪山营地','Snow camp'],['日落航行','Sunset sail'],['山间小屋','Alpine cabin']
];
export const order=[6,2,3,4,5,0,1];

export function Art({n,cls='',style}) {
  const t=useText();
  return <div role="img" aria-label={t(...photos[n])} className={'art '+cls} style={style}>
    {n===6||n===0?<img alt="" draggable="false" className="fs-parallax" src={n===0?pine:panorama}/>:
      <img className="sheet fs-parallax" alt="" draggable="false" src={sheet} style={{
        left:(n%2===0?'0%':'-100%'),top:(-Math.floor(n/2)*100)+'%',
        objectPosition:(n%2===0?'25%':'75%')+' '+['16.667%','50%','83.333%'][Math.floor(n/2)],
        transformOrigin:(n%2===0?'25%':'75%')+' '+['16.667%','50%','83.333%'][Math.floor(n/2)]
      }}/>}
  </div>
}
export function Button({kind='',children,...props}){
  return <button className="fs-button" data-kind={kind} {...props}>{children}</button>
}
export function Seg({list,value,change}){
  return <div className="seg">{list.map((name,i)=><button key={i} aria-pressed={i===value} onClick={()=>change(i)}>{name}</button>)}</div>
}
export function Modal({title,exit,children}) {
  const t=useText(), el=useRef(null);
  useEffect(()=>{const d=el.current; d.showModal();return ()=>d.close()},[]);
  return <dialog ref={el} aria-label={title} className="fs-dialog" onCancel={exit} onClick={e=>{if(e.target===el.current)exit()}}>
    <div onClick={e=>e.stopPropagation()}>
      <div className="between"><h2 className="fs-heading">{title}</h2><Button kind="quiet" onClick={exit} aria-label={t('关闭','Close')}><X/></Button></div>
      {children}
    </div>
  </dialog>
}
export function Stepper({value,change,min=1,max=6}){
  const t=useText();
  return <div className="stepper"><Button disabled={value<=min} onClick={()=>change(value-1)} aria-label={t('减少','Decrease')}><Minus/></Button>
    <b>{value}</b><Button disabled={value>=max} onClick={()=>change(value+1)} aria-label={t('增加','Increase')}><Plus/></Button></div>
}
