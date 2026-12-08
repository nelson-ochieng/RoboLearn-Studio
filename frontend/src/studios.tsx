import {FormEvent,useEffect,useRef,useState} from 'react'
import {useSearchParams} from 'react-router-dom'
import * as THREE from 'three'
import {STLExporter} from 'three/addons/exporters/STLExporter.js'
import {api,download,User} from './api'

type Preview = {columns:string[];rows:number;preview:number[][];removed:number}
type Experiment = {id:number;algorithm:string;metrics:Record<string,number>;predictions:number[];actual?:number[];train_rows:number;test_rows:number;model:Record<string,unknown>}
const sample = 'Hours,Score\n' + Array.from({length:24},(_,i)=>[i+1,38+i*2+(i%3)].join(',')).join('\n')

const classificationSample='Moisture,Temperature,Alert\n'+Array.from({length:40},(_,i)=>{
  const moisture=10+(i*7)%40, temperature=18+(i*11)%16
  return [moisture,temperature,Number(moisture<30)].join(',')
}).join('\n')
const clusteringSample='Temperature,Humidity\n'+Array.from({length:30},(_,i)=>{
  const group=Math.floor(i/10)
  return [18+group*6+(i%4),35+group*13+(i%5)].join(',')
}).join('\n')
const trainingSamples={
  regression:{label:'Study scores · regression',csv:sample,algorithm:'linear',target:'Score'},
  classification:{label:'Greenhouse alert · classification',csv:classificationSample,algorithm:'logistic',target:'Alert'},
  clustering:{label:'Climate groups · clustering',csv:clusteringSample,algorithm:'kmeans',target:''},
  neural:{label:'Greenhouse alert · neural network',csv:classificationSample,algorithm:'mlp',target:'Alert'},
} as const

export function Training({user}:{user:User|null}) {
  const [params]=useSearchParams()
  const key=params.get('sample')
  const initial=key&&Object.hasOwn(trainingSamples,key)?key as keyof typeof trainingSamples:'regression'
  const [dataset,setDataset]=useState(initial)
  const [csv,setCsv]=useState<string>(trainingSamples[initial].csv)
  const [algorithm,setAlgorithm]=useState<string>(trainingSamples[initial].algorithm)
  const [target,setTarget]=useState<string>(trainingSamples[initial].target)
  const [complexity,setComplexity]=useState(3)
  const [split,setSplit]=useState(.25)
  const [drop,setDrop]=useState(false)
  const [preview,setPreview]=useState<Preview>()
  const [results,setResults]=useState<Experiment[]>([])
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{if(user) api<Experiment[]>('/training').then(setResults).catch(error=>setMessage(String(error)))},[user])
  async function act(train:boolean) {
    setBusy(true);setMessage('')
    const payload={csv,target,algorithm,complexity,test_size:split,drop_missing:drop}
    try {
      if (train) {
        const result=await api<Experiment>('/training','POST',payload)
        setResults(previous=>[result,...previous].slice(0,12))
      } else setPreview(await api<Preview>('/training/preview','POST',payload))
    } catch (error) {setMessage(String(error))}
    finally {setBusy(false)}
  }
  return <><h1>AI Training Studio</h1><p>Train Scikit-learn models on your CPU. The worker measures performance on held-out data. CSV limit is 400,000 characters and 5,000 rows.</p>
    <div className="grid"><section className="card"><h2>Dataset</h2>
    <div className="row"><label>Practice dataset<select value={dataset} onChange={event=>setDataset(event.target.value as keyof typeof trainingSamples)}>
      {Object.entries(trainingSamples).map(([id,entry])=><option key={id} value={id}>{entry.label}</option>)}
    </select></label><button type="button" disabled={busy} onClick={()=>{
      const entry=trainingSamples[dataset]
      setCsv(entry.csv);setAlgorithm(entry.algorithm);setTarget(entry.target);setPreview(undefined);setMessage('')
    }}>Load practice dataset</button></div>
    <p className="muted">Practice datasets are synthetic. Use them to learn the workflow.</p>
    <label>Upload numeric CSV<input type="file" accept=".csv,text/csv" onChange={async event=>{
      const file=event.target.files?.[0]
      if (!file) return
      if (file.size>400000) {setMessage('The file exceeds 400 KB.');return}
      try {setCsv(await file.text());setPreview(undefined);setMessage('')} catch {setMessage('Could not read the file.')}
    }}/></label><label>CSV data<textarea rows={8} maxLength={400000} value={csv} onChange={event=>{setCsv(event.target.value);setPreview(undefined)}}/></label>
    <label className="row"><input type="checkbox" checked={drop} onChange={event=>{setDrop(event.target.checked);setPreview(undefined)}}/>Drop rows with missing values</label><button disabled={!user || busy} onClick={()=>act(false)}>Preview dataset</button>
    {preview && <><p>{preview.rows} usable rows · {preview.removed} dropped</p><div className="scroll"><table><thead><tr>{preview.columns.map(name=><th key={name}>{name}</th>)}</tr></thead><tbody>{preview.preview.map((row,i)=><tr key={i}>{row.map((number,j)=><td key={j}>{number}</td>)}</tr>)}</tbody></table></div></>}
    </section><section className="card"><h2>Experiment settings</h2><div className="stack"><label>Algorithm<select value={algorithm} onChange={event=>setAlgorithm(event.target.value)}>
    {Object.entries({linear:'Linear regression',logistic:'Logistic regression',tree:'Decision tree regression',forest:'Random forest regression',kmeans:'K-means',mlp:'Neural network classifier'}).map(([value,title])=><option key={value} value={value}>{title}</option>)}</select></label>
    {algorithm!=='kmeans' && <label>Target column<input value={target} onChange={event=>setTarget(event.target.value)}/></label>}
    <label>Test fraction<input type="number" min=".15" max=".5" step=".05" value={split} onChange={event=>setSplit(Number(event.target.value))}/></label>
    {['tree','forest','kmeans','mlp'].includes(algorithm) && <label>{algorithm==='kmeans'?'Clusters':algorithm==='mlp'?'Half the number of hidden units':'Maximum tree depth'}<input type="number" min={2} max={12} value={complexity} onChange={event=>setComplexity(Number(event.target.value))}/></label>}</div>
    <div className="row"><button className="primary" disabled={!user || busy} onClick={()=>act(true)}>Train model</button></div>
    {!user && <p>Sign in to preview datasets and save experiments.</p>}{busy && <p role="status">Working…</p>}{message && <p role="alert" className="error">{message}</p>}
    </section></div><h2>Saved experiments</h2>{!results.length && <p className="muted">Train a model to see its metrics here.</p>}
    <div className="grid">{results.map(run=><article className="card" key={run.id}><h3>{run.algorithm} · Experiment {run.id}</h3><p>{run.train_rows} training rows · {run.test_rows} test rows</p>
      <dl>{Object.entries(run.metrics).map(([metric,value])=><div className="row" key={metric}><dt>{metric}</dt><dd>{value.toFixed(4)}</dd></div>)}</dl>
      {Array.isArray(run.model.loss_curve) && <LossCurve values={run.model.loss_curve as number[]}/>}
      <details><summary>Holdout predictions</summary><pre>{JSON.stringify({actual:run.actual,predicted:run.predictions},null,2)}</pre></details><Predict experiment={run}/><div className="row"><button onClick={()=>download('experiment-'+run.id+'.json',JSON.stringify(run,null,2),'application/json')}>Export model and metrics</button></div>
    </article>)}</div></>
}

function Predict({experiment}:{experiment:Experiment}) {
  const features=experiment.model.features as string[]
  const [result,setResult]=useState('')
  const [busy,setBusy]=useState(false)
  async function calculate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true)
    const values=Array.from(new FormData(event.currentTarget).values(),Number)
    try {setResult('Prediction: '+(await api<{prediction:number}>(`/training/${experiment.id}/predict`,'POST',{values})).prediction.toPrecision(7))}
    catch(error){setResult(String(error))}
    finally{setBusy(false)}
  }
  return <details className="mt-3"><summary>Test a new input</summary><form className="stack mt-2" onSubmit={calculate}>
    {features.map(name=><label key={name}>{name}<input type="number" step="any" name={name} required/></label>)}
    <div><button disabled={busy}>Predict</button></div>{result&&<p role="status">{result}</p>}
  </form></details>
}

function LossCurve({values}:{values:number[]}) {
  if (!values.length) return null
  const max=Math.max(...values)
  const min=Math.min(...values)
  return <svg viewBox="0 0 240 70" role="img" aria-label="Training loss by iteration">
    <polyline fill="none" stroke="var(--cyan)" strokeWidth="2" points={values.map((value,i)=>[i*240/Math.max(1,values.length-1),65-(value-min)*60/Math.max(1e-9,max-min)].join(',')).join(' ')}/>
  </svg>
}

export function Maths() {
  const [volts,setVolts]=useState('3')
  const [ohms,setOhms]=useState('300')
  const [radius,setRadius]=useState('4')
  const [rpm,setRpm]=useState('60')
  function number(value:string) {return value.trim() !== '' && Number.isFinite(Number(value))}
  const current=number(volts)&&number(ohms)&&Number(ohms)>0 ? Number(volts)/Number(ohms)*1000 : NaN
  const speed=number(radius)&&number(rpm)&&Number(radius)>0&&Number(rpm)>=0 ? 2*Math.PI*Number(radius)/100*Number(rpm)/60 : NaN
  return <><h1>Mathematics and Science</h1><div className="grid">
    <div className="card"><h2>Ohm’s law</h2><p>Current = voltage ÷ resistance</p><label>Voltage (V)<input type="number" step="any" value={volts} onChange={e=>setVolts(e.target.value)}/></label><label>Resistance (Ω)<input type="number" step="any" value={ohms} onChange={e=>setOhms(e.target.value)}/></label><p aria-live="polite">{Number.isFinite(current)?current.toFixed(3)+' mA':'Enter a voltage and a positive resistance.'}</p></div>
    <div className="card"><h2>Wheel speed</h2><p>Speed = circumference × revolutions per second</p><label>Radius (cm)<input type="number" step="any" value={radius} onChange={e=>setRadius(e.target.value)}/></label><label>Revolutions per minute<input type="number" step="any" value={rpm} onChange={e=>setRpm(e.target.value)}/></label><p aria-live="polite">{Number.isFinite(speed)?speed.toFixed(3)+' m/s':'Enter a positive radius and non-negative RPM.'}</p></div>
  </div></>
}

function chassis(width:number,length:number) {
  const group=new THREE.Group()
  const yellow=new THREE.MeshStandardMaterial({color:0x38bdf8,metalness:.25,roughness:.4})
  const tyre=new THREE.MeshStandardMaterial({color:0x152032,roughness:.8})
  const base=new THREE.Mesh(new THREE.BoxGeometry(width,.16,length),yellow)
  base.position.y=.28
  group.add(base)
  for (const side of [-1,1]) for (const end of [-1,1]) {
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.15,24),tyre)
    wheel.rotation.z=Math.PI/2
    wheel.position.set(side*(width/2+.08),.22,end*length*.33)
    group.add(wheel)
  }
  return group
}
function dispose(group:THREE.Object3D) {
  const materials=new Set<THREE.Material>()
  group.traverse(node=>{
    if (node instanceof THREE.Mesh || node instanceof THREE.Line) {
      node.geometry.dispose()
      for (const material of Array.isArray(node.material)?node.material:[node.material]) materials.add(material)
    }
  })
  materials.forEach(material=>material.dispose())
}

export function Engineering({robot=false}:{robot?:boolean}) {
  const container=useRef<HTMLDivElement>(null)
  const [width,setWidth]=useState(120)
  const [length,setLength]=useState(160)
  const [left,setLeft]=useState(1)
  const [right,setRight]=useState(1)
  const [running,setRunning]=useState(false)
  const [reset,setReset]=useState(0)
  const [error,setError]=useState('')
  const controls=useRef({left,right,running})
  useEffect(()=>{controls.current={left,right,running}},[left,right,running])
  useEffect(()=>{
    const element=container.current
    if (!element) return
    let renderer:THREE.WebGLRenderer
    try { renderer=new THREE.WebGLRenderer({antialias:true});setError('') }
    catch { setError('WebGL is unavailable. You can still export geometry or run the Webots project.');return }
    const scene=new THREE.Scene()
    scene.background=new THREE.Color(0x0d192b)
    const camera=new THREE.PerspectiveCamera(42,1,.1,100)
    camera.position.set(4,4,5)
    camera.lookAt(0,.15,0)
    const vehicle=chassis(width/100,length/100)
    scene.add(vehicle,new THREE.GridHelper(12,24,0x2563a9,0x233955),new THREE.HemisphereLight(0xdbeafe,0x5a6476,2))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
    element.appendChild(renderer.domElement)
    const resize=new ResizeObserver(()=>{
      const w=element.clientWidth || 1,h=element.clientHeight || 1
      camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)
    })
    resize.observe(element)
    let last=performance.now(),angle=0
    renderer.setAnimationLoop(time=>{
      const dt=Math.min((time-last)/1000,.05)
      last=time
      if (robot && controls.current.running) {
        const {left:l,right:r}=controls.current
        const velocity=(l+r)/2
        angle+=(l-r)*dt/1.35
        vehicle.rotation.y=angle
        vehicle.position.x=Math.max(-4,Math.min(4,vehicle.position.x+Math.sin(angle)*velocity*dt))
        vehicle.position.z=Math.max(-4,Math.min(4,vehicle.position.z+Math.cos(angle)*velocity*dt))
      } else if (!robot) vehicle.rotation.y+=dt*.45
      renderer.render(scene,camera)
    })
    return ()=>{resize.disconnect();renderer.setAnimationLoop(null);renderer.dispose();dispose(scene);renderer.domElement.remove()}
  },[robot,width,length,reset])
  function exportDesign() {
    const model=chassis(width,length)
    // Scene scale is 100 millimetres per unit. STL stores unitless coordinates.
    model.scale.setScalar(100)
    model.updateMatrixWorld(true)
    download('robo-chassis-mm.stl',new STLExporter().parse(model))
    dispose(model)
  }
  return <><h1>{robot?'Robotics Laboratory':'Engineering Studio'}</h1><p>{robot?'Explore differential-drive kinematics in the browser. Run the included Webots world for controller execution with physics.':'Explore chassis proportions and export a mesh in millimetres.'}</p>
    <div className="card"><div ref={container} className="viewport" aria-label="3D chassis view"/>{error && <p role="alert">{error}</p>}
    {robot ? <div className="row"><label>Left wheel speed<input type="range" min="-2" max="2" step=".1" value={left} onChange={e=>setLeft(Number(e.target.value))}/>{left}</label><label>Right wheel speed<input type="range" min="-2" max="2" step=".1" value={right} onChange={e=>setRight(Number(e.target.value))}/>{right}</label><button className="primary" onClick={()=>setRunning(!running)}>{running?'Pause':'Drive'}</button><button onClick={()=>{setRunning(false);setReset(reset+1)}}>Reset position</button></div> :
    <div className="row"><label>Width ({width} mm)<input type="range" min={80} max={250} value={width} onChange={e=>setWidth(Number(e.target.value))}/></label><label>Length ({length} mm)<input type="range" min={80} max={300} value={length} onChange={e=>setLength(Number(e.target.value))}/></label><button onClick={exportDesign}>Export STL</button></div>}</div>
    {robot && <section className="card mt-4"><h2>Webots controller lab</h2><p>On Windows, run <code>.\scripts\Webots.ps1</code> from the repository. The example drives a differential-drive robot and prints wheel sensor readings.</p></section>}</>
}

export function Tutor({course,user}:{course?:string;user:User|null}) {
  const [question,setQuestion]=useState('')
  const [answer,setAnswer]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function ask(event:FormEvent) {
    event.preventDefault();setBusy(true);setError('');setAnswer('')
    try {setAnswer((await api<{answer:string}>('/tutor','POST',{course,question})).answer)}
    catch (problem) {setError(String(problem))}
    finally {setBusy(false)}
  }
  return <form className="card stack" onSubmit={ask}><h2>Local AI tutor</h2><p>Uses your installed Ollama model{course?' and the current course':''}.</p><label>Question<textarea rows={3} required maxLength={4000} value={question} onChange={e=>setQuestion(e.target.value)}/></label><div><button disabled={!user||busy}>{busy?'Waiting for Ollama…':'Ask tutor'}</button></div>{!user&&<p>Sign in to ask a question.</p>}{answer&&<pre aria-live="polite">{answer}</pre>}{error&&<p role="alert" className="error">{error}</p>}</form>
}
