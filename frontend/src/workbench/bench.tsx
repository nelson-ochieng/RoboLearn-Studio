import {PointerEvent as Pointer,useEffect,useMemo,useRef,useState} from 'react'
import {useSearchParams} from 'react-router-dom'
import {download,local,store} from '../api'
import {Circuit,initialValue,isBreadboard,key,Kind,palette,parseCircuit,parts,pinsFor,position,rows,stateControls,Terminal} from './model'
import {analyze} from './netlist'
import {projectCircuit,projects,troubleshooting} from './projects'
import {makeSimulation} from './simulator'
import {componentPhotos} from './component-photos'

type Reading=ReturnType<ReturnType<typeof makeSimulation>['step']>
type Point={x:number;y:number}
type Drag={id:string|null;point:Point;origin:Point}
const savedKey='breadboard-workbench'
const fresh=(project:keyof typeof projects)=>projectCircuit(project)
const empty:Circuit={parts:[],wires:[],hex:'',sketch:''}

export function Workbench() {
  const [query]=useSearchParams()
  const requested=query.get('project')
  const [project,setProject]=useState<keyof typeof projects>(requested&&Object.hasOwn(projects,requested)?requested as keyof typeof projects:'basic')
  const [circuit,setCircuit]=useState<Circuit>(()=>fresh(project))
  const [selection,setSelection]=useState('')
  const [wire,setWire]=useState('')
  const [reconnect,setReconnect]=useState('')
  const [pending,setPending]=useState<Terminal|null>(null)
  const [mode,setMode]=useState<'wire'|'continuity'>('wire')
  const [color,setColor]=useState(palette[0])
  const [zoom,setZoom]=useState(1)
  const [offset,setOffset]=useState<Point>({x:0,y:0})
  const [status,setStatus]=useState('')
  const [terminal,setTerminal]=useState('')
  const [running,setRunning]=useState(false)
  const [reading,setReading]=useState<Reading>()
  const engine=useRef<ReturnType<typeof makeSimulation>|null>(null)
  const latest=useRef(circuit)
  latest.current=circuit
  const svg=useRef<SVGSVGElement>(null)
  const drag=useRef<Drag|null>(null)
  const analysis=useMemo(()=>analyze(circuit),[circuit])
  const components=useMemo(()=>new Map(circuit.parts.map(part=>[part.id,part])),[circuit.parts])
  const part=components.get(selection)
  const reference=part&&componentPhotos[part.kind]

  function reset() {setRunning(false);engine.current=null;setReading(undefined)}
  function change(next:Circuit) {reset();setCircuit(next)}
  function replace(next:Circuit) {change(next);setSelection('');setWire('');setPending(null);setReconnect('');setStatus('')}
  function movePart(id:string,x:number,y:number) {
    setCircuit(previous=>({...previous,parts:previous.parts.map(part=>part.id===id?{...part,x,y}:part)}))
  }
  function add(kind:Kind,point?:Point) {
    if(circuit.parts.length>=32){setStatus('The workbench supports up to 32 components.');return}
    const id=crypto.randomUUID()
    const x=Math.max(-4900,Math.min(4900,point?.x??(50-offset.x/zoom+circuit.parts.length*14)))
    const y=Math.max(-4900,Math.min(4900,point?.y??(60-offset.y/zoom+circuit.parts.length*12)))
    change({...circuit,parts:[...circuit.parts,{id,kind,x,y,rotation:0,value:initialValue(kind)}]})
    setSelection(id)
  }
  function endpoint(next:Terminal) {
    setTerminal(parts[components.get(next.part)!.kind].label+' '+next.pin)
    if(!pending){setPending(next);setStatus(mode==='wire'?'Select the other terminal.':'Select a second terminal to test continuity.');return}
    if(key(next)===key(pending)){setPending(null);setReconnect('');setStatus('Terminal selection cleared.');return}
    if(mode==='continuity'){setStatus(analysis.connected(pending,next)?'Continuity: the terminals share a conductive net.':'Open circuit: the terminals are on separate nets.')}
    else if(!reconnect&&circuit.wires.length>=128)setStatus('The workbench supports up to 128 jumper wires.')
    else if(circuit.wires.some(item=>item.id!==reconnect&&((key(item.a)===key(next)&&key(item.b)===key(pending))||(key(item.b)===key(next)&&key(item.a)===key(pending)))))setStatus('A jumper already connects those terminals.')
    else {
      const updated={id:reconnect||crypto.randomUUID(),a:pending,b:next,color}
      change({...circuit,wires:reconnect?circuit.wires.map(item=>item.id===reconnect?updated:item):[...circuit.wires,updated]})
      setStatus(reconnect?'Jumper reconnected.':'Jumper connected.')
    }
    setPending(null);setReconnect('')
  }
  function sample() {
    try {
      engine.current??=makeSimulation(latest.current,id=>latest.current.parts.find(item=>item.id===id)?.value??40)
      const result=engine.current.step(latest.current)
      setReading(result)
      if(result.faults.length)setRunning(false)
      return !result.faults.length
    }catch(error){setRunning(false);setStatus(String(error));return false}
  }
  useEffect(()=>{
    if(!running)return
    const timer=window.setInterval(sample,22)
    return ()=>window.clearInterval(timer)
  },[running])
  function point(event:{clientX:number;clientY:number}):Point {
    const transform=svg.current?.getScreenCTM()
    if(!transform)return {x:0,y:0}
    const transformed=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse())
    return {x:transformed.x,y:transformed.y}
  }
  function startDrag(event:Pointer<SVGElement>,id:string|null) {
    if(event.button!==0)return
    event.stopPropagation()
    const item=id?components.get(id):null
    if(id){setSelection(id);setWire('')}
    drag.current={id,point:point(event),origin:item??offset}
    svg.current?.setPointerCapture(event.pointerId)
  }
  function onMove(event:Pointer<SVGSVGElement>) {
    if(!drag.current)return
    const {id,point:start,origin}=drag.current
    const end=point(event)
    if(id)movePart(id,Math.max(-4900,Math.min(4900,origin.x+(end.x-start.x)/zoom)),Math.max(-4900,Math.min(4900,origin.y+(end.y-start.y)/zoom)))
    else setOffset({x:origin.x+end.x-start.x,y:origin.y+end.y-start.y})
  }
  function restore() {
    try{
      const raw=local<string>(savedKey,'')
      if(!raw)throw new Error('No local circuit has been saved.')
      replace(parseCircuit(raw));setStatus('Saved circuit loaded.')
    }catch(error){setStatus(String(error))}
  }
  const selectedWire=circuit.wires.find(item=>item.id===wire)
  function chooseWire(id:string,wireColor:string) {setWire(id);setSelection('');setColor(wireColor)}
  const selectedProject=projects[project]

  return <><h1>Electronics workbench</h1><p>Place components, connect terminals and check continuity before running AVR firmware.</p>
    <div className="row"><label>Practical<select value={project} onChange={event=>setProject(event.target.value as keyof typeof projects)}>
      {Object.entries(projects).map(([id,item])=><option key={id} value={id}>{item.title}</option>)}</select></label>
      <button onClick={()=>{replace(fresh(project));setOffset({x:0,y:0});setZoom(1)}}>Load practical</button>
      <button onClick={()=>replace(empty)}>Blank circuit</button>
      <button onClick={()=>{try{store(savedKey,JSON.stringify(circuit));setStatus('Circuit saved on this device.')}catch(error){setStatus(String(error))}}}>Save circuit</button>
      <button onClick={restore}>Load saved circuit</button>
      <button onClick={()=>download('robolearn-circuit.json',JSON.stringify(circuit,null,2),'application/json')}>Export JSON</button>
      <label>Import circuit<input type="file" accept=".json,application/json" onChange={async event=>{
        const input=event.currentTarget,file=input.files?.[0];input.value=''
        if(!file)return
        try{if(file.size>500000)throw new Error('Circuit file exceeds 500 KB');replace(parseCircuit(await file.text()));setStatus('Circuit imported.')}
        catch(error){setStatus(String(error))}
      }}/></label>
    </div>
    <div className="bench-layout">
      <aside className="card bench-library"><h2>Components</h2><p className="muted">Drag to the canvas or click to add.</p>
        {(Object.keys(parts) as Kind[]).map(kind=><button key={kind} draggable onDragStart={event=>event.dataTransfer.setData('application/x-robo-part',kind)} onClick={()=>add(kind)}>{componentPhotos[kind]&&<img className="bench-thumbnail" src={componentPhotos[kind]?.src} alt="" aria-hidden="true" width={40} height={32} draggable={false}/>}
          <span>{parts[kind].label}</span></button>)}
      </aside>
      <section className="card bench-panel">
        <div className="row">
          <button aria-pressed={mode==='wire'} onClick={()=>{setMode('wire');setPending(null);setReconnect('')}}>Wire</button>
          <button aria-pressed={mode==='continuity'} onClick={()=>{setMode('continuity');setPending(null);setReconnect('')}}>Test continuity</button>
          <label>Wire colour<select value={color} onChange={event=>{setColor(event.target.value);if(selectedWire)setCircuit({...circuit,wires:circuit.wires.map(item=>item.id===wire?{...item,color:event.target.value}:item)})}}>
            {palette.map((item,i)=><option key={item} value={item}>{['Red','Slate','Green','Blue','Yellow','Purple'][i]}</option>)}
          </select></label>
          <label>Zoom<input type="range" min=".5" max="2.5" step=".1" value={zoom} onChange={event=>setZoom(Number(event.target.value))}/></label>
          <button onClick={()=>{setZoom(1);setOffset({x:0,y:0})}}>Reset view</button>
          {pending&&<button onClick={()=>{setPending(null);setReconnect('');setStatus('Terminal selection cleared.')}}>Cancel terminal</button>}
        </div>
        <svg className="bench-canvas" ref={svg} viewBox="0 0 860 520" aria-label="Circuit workspace" onDragOver={event=>event.preventDefault()} onDrop={event=>{
          event.preventDefault()
          const kind=event.dataTransfer.getData('application/x-robo-part') as Kind
          const p=point(event)
          if(Object.hasOwn(parts,kind))add(kind,{x:(p.x-offset.x)/zoom,y:(p.y-offset.y)/zoom})
        }} onPointerDown={event=>startDrag(event,null)} onPointerMove={onMove} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
          <defs><pattern id="bench-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#324762"/></pattern></defs>
          <rect width="100%" height="100%" fill="url(#bench-grid)"/>
          <g transform={`translate(${offset.x} ${offset.y}) scale(${zoom})`}>
            {circuit.parts.map(item=>{
              const [w,h]=parts[item.kind].size
              const label=parts[item.kind].label
              return <g key={item.id} transform={`translate(${item.x} ${item.y}) rotate(${item.rotation} ${w/2} ${h/2})`}>
                <rect className="bench-part" width={w} height={h} rx="7" fill={isBreadboard(item.kind)?'#d8e0e9':reading?.lights[item.id]?.amps?'#a52b3b':'#213c54'} stroke={selection===item.id?'#67e8f9':'#527087'} strokeWidth="2" onPointerDown={event=>startDrag(event,item.id)}/>
                <text className="bench-caption" x="9" y="16" fill={isBreadboard(item.kind)?'#162737':'#edf5ff'}>{label}{item.kind==='resistor'?' '+item.value+' Ω':''}</text>
                {isBreadboard(item.kind)&&<><rect x="22" y="109" width={w-33} height="10" rx="3" fill="#93a4b6" pointerEvents="none"/><path d={item.kind==='full'?'M22,26H386 M407,26H805 M22,175H386 M407,175H805':`M22,26H${w-10} M22,175H${w-10}`} stroke="#c24c55" pointerEvents="none"/>
                  {Array.from({length:rows(item.kind)},(_,i)=>i+1).filter(i=>i===1||i%5===0).map(i=><text key={i} className="bench-pin-label" x={32+(i-1)*12} y="56" textAnchor="middle" fill="#20344c">{i}</text>)}
                  {Array.from('ABCDEFGHIJ').map((letter,i)=><text key={letter} className="bench-pin-label" x="11" y={67+i*10+(i>=5?14:0)} fill="#20344c">{letter}</text>)}</>}
              </g>
            })}
            {circuit.wires.map(item=>{
              const a=position(components.get(item.a.part)!,item.a.pin),b=position(components.get(item.b.part)!,item.b.pin)
              return <g key={item.id}><path d={`M${a.x},${a.y} L${b.x},${b.y}`} stroke="transparent" strokeWidth="13" role="button" tabIndex={0} aria-label={`Jumper from ${parts[components.get(item.a.part)!.kind].label} ${item.a.pin} to ${parts[components.get(item.b.part)!.kind].label} ${item.b.pin}`} onPointerDown={event=>event.stopPropagation()} onClick={()=>chooseWire(item.id,item.color)}
                onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();chooseWire(item.id,item.color)}}}/>
                <path d={`M${a.x},${a.y} L${b.x},${b.y}`} stroke={item.color} strokeWidth={wire===item.id?5:3} pointerEvents="none"/></g>
            })}
            {circuit.parts.map(item=>{
              const bread=isBreadboard(item.kind)
              return <g key={item.id}>{pinsFor(item.kind).map(pin=>{
                const t={part:item.id,pin:pin.pin},p=position(item,pin.pin)
                const active=pending&&key(t)===key(pending)
                const label=parts[item.kind].label+' '+pin.pin
                return <g key={pin.pin} transform={`translate(${p.x} ${p.y})`}>
                  <circle className="bench-terminal" cx="0" cy="0" r={bread?3.4:5} fill={active?'#ffd166':'#132236'} stroke={active?'#fff2b4':bread?'#73879b':'#9ccdff'} role="button" tabIndex={bread?-1:0} aria-label={label} onPointerDown={event=>event.stopPropagation()} onFocus={()=>setTerminal(label)} onClick={()=>endpoint(t)}
                    onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();endpoint(t)}}}><title>{label}</title></circle>
                  {!bread&&<text className="bench-pin-label" textAnchor="middle" y="-8" fill="#e2ecf8">{pin.pin}</text>}
                </g>
              })}</g>
            })}
          </g>
        </svg>
        <div className="row"><span className="muted">Drag empty space to pan. Click two holes or labelled terminals to connect them.</span></div>
        {terminal&&<p>Terminal <strong>{terminal}</strong></p>}
        {part&&<div className="row"><strong>{parts[part.kind].label}</strong><button onClick={()=>setCircuit({...circuit,parts:circuit.parts.map(item=>item.id===part.id?{...item,rotation:(item.rotation+90)%360}:item)})}>Rotate 90°</button>
          <button onClick={()=>{change({...circuit,parts:circuit.parts.filter(item=>item.id!==part.id),wires:circuit.wires.filter(item=>item.a.part!==part.id&&item.b.part!==part.id)});setSelection('');setPending(null);setReconnect('');setWire('')}}>Delete component</button></div>}
        {reference&&<figure className="bench-reference">
          <img src={reference.src} alt={reference.description}/>
          <figcaption><strong>{reference.description}</strong><br/>Hardware reference. Use the labelled canvas terminals for wiring.<br/>
            <a href={'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(reference.file)} target="_blank" rel="noreferrer">{reference.author} · {reference.license}</a>
          </figcaption>
        </figure>}
        {selectedWire&&<div className="row"><span>{selectedWire.a.pin} → {selectedWire.b.pin}</span><button onClick={()=>{setPending(selectedWire.a);setMode('wire');setReconnect(wire);setStatus('Select the new wire endpoint.')}}>Reconnect wire</button>
          <button onClick={()=>{change({...circuit,wires:circuit.wires.filter(item=>item.id!==wire)});setWire('')}}>Delete wire</button></div>}
        {status&&<p role="status">{status}</p>}
      </section>
    </div>
    <div className="grid">
      <section className="card"><h2>Component controls</h2>
        {circuit.parts.map(item=>{
          const control=stateControls[item.kind]
          if(!control)return null
          function adjust(value:number){
            if(!Number.isFinite(value)||value<control!.min||value>control!.max)return
            setCircuit({...circuit,parts:circuit.parts.map(p=>p.id===item.id?{...p,value}:p)})
          }
          return <div className="row" key={item.id}>{item.kind==='button'||item.kind==='pir'||item.kind==='ir'?
            <label><input type="checkbox" checked={item.value===1} onChange={event=>adjust(Number(event.target.checked))}/> {control.label}</label>:
            <label>{control.label} ({item.value} {control.unit})<input type={item.kind==='resistor'?'number':'range'} min={control.min} max={control.max} value={item.value} onChange={event=>adjust(Number(event.target.value))}/></label>}</div>
        })}
        <h3>Circuit diagnostics</h3>
        {[...analysis.errors,...analysis.warnings,...(reading?.faults??[])].map((fault,i)=><p className="error" key={i}>{fault}</p>)}
        {reading&&Object.entries(reading.lights).map(([id,state])=><p key={id}>{parts.led.label} {circuit.parts.filter(item=>item.kind==='led').findIndex(item=>item.id===id)+1}: {state.amps>0?'on':'off'} · {(state.amps*1000).toFixed(1)} mA estimated {state.fault&&'· '+state.fault}</p>)}
        {reading&&Object.entries(reading.actuators).map(([id,state])=><p key={id}>{state}</p>)}
        {reading&&Object.entries(reading.displays).map(([id,lines])=><pre key={id} aria-label="LCD output">{lines.join('\n')}</pre>)}
        {!analysis.errors.size&&!analysis.warnings.size&&!reading?.faults.length&&<p className="muted">No static supply or sensor wiring faults detected. Run firmware to check driven outputs.</p>}
      </section>
      <section className="card"><h2>Firmware and serial</h2>
        <label>Arduino sketch<textarea className="font-mono" rows={6} maxLength={40000} value={circuit.sketch} onChange={event=>setCircuit({...circuit,sketch:event.target.value})}/></label>
        <div className="row"><button onClick={()=>download('Workbench.ino',circuit.sketch)}>Download sketch</button></div>
        <p className="muted">Compile the sketch using Arduino IDE or Arduino CLI. Paste the non-bootloader HEX below to run it.</p>
        <label>Import compiled HEX<input type="file" accept=".hex,text/plain" onChange={async event=>{
          const input=event.currentTarget,file=input.files?.[0];input.value=''
          if(!file)return
          try{if(file.size>300000)throw new Error('HEX file exceeds 300 KB');const hex=await file.text();change({...circuit,hex});setStatus('Firmware loaded. Run circuit to validate it.')}
          catch(error){setStatus(String(error))}
        }}/></label>
        <label>Intel HEX<textarea className="font-mono" rows={3} maxLength={300000} value={circuit.hex} onChange={event=>change({...circuit,hex:event.target.value})}/></label>
        <div className="row"><button className="primary" disabled={running||!circuit.hex||!!analysis.errors.size} onClick={()=>setRunning(sample())}>Run circuit</button>
          <button disabled={!running} onClick={()=>setRunning(false)}>Pause</button>
          <button disabled={running||!circuit.hex||!!analysis.errors.size} onClick={sample}>Step</button><button onClick={reset}>Reset CPU</button></div>
        <p>{reading?reading.cycles.toLocaleString()+' AVR cycles executed':'Firmware stopped'}</p>
        {reading&&<p>D3/D5/D6/D9/D10/D11 duty · {Object.entries(reading.duty).map(([pin,duty])=>'D'+pin+' '+Math.round(duty)+'%').join(' · ')}</p>}
        <h3>Serial monitor</h3><pre>{reading?.serial||'No bytes received.'}</pre>
      </section>
      <section className="card"><h2>{selectedProject.title}</h2><h3>Physical wiring</h3><p>{selectedProject.build}</p>
        <h3>Expected output</h3><p>{selectedProject.expected}</p><h3>Troubleshooting</h3><p>{troubleshooting[project]}</p>
        <h3>Assessment</h3><p>{selectedProject.check}</p></section>
    </div></>
}
