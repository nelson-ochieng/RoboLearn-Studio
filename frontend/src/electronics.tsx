import {useEffect,useRef,useState} from 'react'
import {useSearchParams} from 'react-router-dom'
import {download} from './api'
import {Uno} from './avr'
import {applyInputs, attachUltrasonic, presets, Preset, readIndicator, startingWiring, Wiring} from './circuits'

function Pins({label,value,onChange,analog=false}:{label:string;value:number|null;onChange:(pin:number|null)=>void;analog?:boolean}) {
  const pins=analog?[0,1,2,3,4,5]:[2,3,4,5,6,7,8,9,10,11,12,13]
  return <label>{label}<select value={value??''} onChange={event=>onChange(event.target.value===''?null:Number(event.target.value))}>
    <option value="">Disconnected</option>
    {pins.map(pin=><option key={pin} value={pin}>{analog?'A':'D'}{pin}</option>)}
  </select></label>
}

export function Electronics() {
  const [query]=useSearchParams()
  const project=query.get('project')
  const initial=project==='button'||project==='analog'||project==='distance'?project:'basic'
  return <CircuitLab key={initial} initial={initial}/>
}

function CircuitLab({initial}:{initial:Preset}) {
  const [preset,setPreset]=useState(initial)
  const [boardName,setBoardName]=useState('Arduino Uno')
  const [hex,setHex]=useState(presets[initial].hex)
  const [wiring,setWiring]=useState(()=>startingWiring(initial))
  const [pressed,setPressed]=useState(false)
  const [voltage,setVoltage]=useState(0)
  const [distance,setDistance]=useState(40)
  const target=useRef(40)
  const [sketch,setSketch]=useState(presets[initial].sketch)
  const [running,setRunning]=useState(false)
  const [reading,setReading]=useState<{lit:boolean;cycles:number;serial:string}>()
  const [error,setError]=useState('')
  const engine=useRef<Uno|null>(null)
  const buttonTimer=useRef<number|undefined>(undefined)
  const digitalTerminals=[wiring.led,wiring.button,wiring.trigger,wiring.echo].filter(value=>value!==null)
  const short=new Set(digitalTerminals).size!==digitalTerminals.length
  useEffect(()=>()=>window.clearTimeout(buttonTimer.current),[])

  function reset() {
    setRunning(false)
    engine.current=null
    setReading(undefined)
    setError('')
  }
  function changePreset(next:Preset) {
    reset()
    setPreset(next)
    setHex(presets[next].hex)
    setWiring(startingWiring(next))
    setPressed(false)
    setVoltage(0)
    setDistance(40);target.current=40
    setSketch(presets[next].sketch)
  }
  function wire<K extends keyof Wiring>(terminal:K,value:Wiring[K]) {
    reset()
    setWiring(previous=>({...previous,[terminal]:value}))
  }
  function sample() {
    const board=engine.current
    if (!board) return
    applyInputs(board,wiring,pressed,voltage)
    board.step(160_000)
    setReading({lit:readIndicator(board,wiring),cycles:board.cpu.cycles,serial:board.serial})
  }
  useEffect(()=>{
    if (!running || short) return
    const timer=window.setInterval(sample,12)
    return ()=>window.clearInterval(timer)
  },[running,wiring,pressed,voltage,short])
  function start(continuous:boolean) {
    try {
      if(!engine.current){
        engine.current=new Uno(hex)
        attachUltrasonic(engine.current,wiring,()=>target.current)
      }
      sample()
      setRunning(continuous)
      setError('')
    } catch (problem) {
      setRunning(false)
      setError(String(problem))
    }
  }
  function pulse() {
    window.clearTimeout(buttonTimer.current)
    setPressed(true)
    buttonTimer.current=window.setTimeout(()=>setPressed(false),250)
  }

  return <><h1>Electronics Laboratory</h1><p>Wire a button, potentiometer, ultrasonic sensor and LED to a virtual board. AVR8js executes the firmware and reads the GPIO and the ADC inputs.</p>
    <div className="row"><label>Board<select value={boardName} onChange={event=>{reset();setBoardName(event.target.value)}}>
      <option>Arduino Uno</option><option>Arduino Nano (classic ATmega328P)</option>
    </select></label><label>Guided project<select value={preset} onChange={event=>changePreset(event.target.value as Preset)}>
      {Object.entries(presets).map(([id,item])=><option key={id} value={id}>{item.title}</option>)}
    </select></label><button onClick={()=>changePreset(preset)}>Restore project wiring and firmware</button></div>
    <div className="grid"><section className="card"><h2>Virtual circuit</h2>
      <h3>LED and series resistor</h3><Pins label="LED signal pin" value={wiring.led} onChange={pin=>wire('led',pin)}/>
      <label className="row"><input type="checkbox" checked={wiring.ledGround} onChange={event=>wire('ledGround',event.target.checked)}/>Connect LED ground wire</label>
      <p><span className={'led ' + (reading?.lit && !short?'on':'')}/> {short?'Circuit paused':reading?reading.lit?'LED on':'LED off':'Awaiting firmware execution'}</p>
      <h3>Momentary push button</h3><Pins label="Button signal pin" value={wiring.button} onChange={pin=>wire('button',pin)}/>
      <label className="row"><input type="checkbox" checked={wiring.buttonGround} onChange={event=>wire('buttonGround',event.target.checked)}/>Connect button ground wire</label>
      <label className="row"><input type="checkbox" checked={pressed} onChange={event=>{window.clearTimeout(buttonTimer.current);setPressed(event.target.checked)}}/>Hold button down</label>
      {wiring.button===2&&<button disabled={!reading} onClick={pulse}>Press D2 for 250 ms</button>}
      <h3>10 kΩ potentiometer</h3><Pins label="Potentiometer wiper pin" analog value={wiring.wiper} onChange={pin=>wire('wiper',pin)}/>
      <label className="row"><input type="checkbox" checked={wiring.potPower} onChange={event=>wire('potPower',event.target.checked)}/>Connect potentiometer to 5V</label>
      <label className="row"><input type="checkbox" checked={wiring.potGround} onChange={event=>wire('potGround',event.target.checked)}/>Connect potentiometer to GND</label>
      <label>Potentiometer position ({Math.round(voltage*20)}%)<input type="range" min="0" max="5" step=".05" value={voltage} onChange={event=>setVoltage(Number(event.target.value))}/></label>
      <h3>HC-SR04 ultrasonic sensor</h3>
      <Pins label="Sensor TRIG pin" value={wiring.trigger} onChange={pin=>wire('trigger',pin)}/>
      <Pins label="Sensor ECHO pin" value={wiring.echo} onChange={pin=>wire('echo',pin)}/>
      <label className="row"><input type="checkbox" checked={wiring.sonarPower} onChange={event=>wire('sonarPower',event.target.checked)}/>Connect sensor to 5V</label>
      <label className="row"><input type="checkbox" checked={wiring.sonarGround} onChange={event=>wire('sonarGround',event.target.checked)}/>Connect sensor to GND</label>
      <label>Object distance ({distance} cm)<input type="range" min="2" max="400" value={distance} onChange={event=>{const value=Number(event.target.value);setDistance(value);target.current=value}}/></label>
      {short&&<p role="alert" className="error">Two digital terminals share a signal pin. Assign a separate pin to each terminal before continuing.</p>}
    </section><section className="card"><h2>ATmega328P firmware</h2><label>Intel HEX<textarea rows={6} maxLength={300_000} value={hex} onChange={event=>{reset();setHex(event.target.value)}}/></label>
    <div className="row"><button className="primary" onClick={()=>start(true)} disabled={running||short}>Run</button><button onClick={()=>setRunning(false)} disabled={!running}>Pause</button><button onClick={()=>start(false)} disabled={running||short}>Step</button><button onClick={reset}>Reset CPU</button></div>
    <p aria-live="polite">{reading ? reading.cycles.toLocaleString() + ' AVR cycles executed' : 'Ready'}</p>{error&&<p role="alert" className="error">{error}</p>}
    <h3>Serial monitor</h3><pre>{reading?.serial || 'No bytes received.'}</pre>
    {presets[preset].sketch&&<details><summary>Edit Arduino sketch</summary><label>Sketch draft<textarea className="font-mono" rows={12} value={sketch} onChange={event=>setSketch(event.target.value)}/></label><p>Compile the draft in Arduino IDE or Arduino CLI and load its HEX to test your changes.</p><button onClick={()=>{const name=preset==='button'?'ButtonLamp':preset==='analog'?'AnalogAlarm':'DistanceAlarm';download(name+'.ino',sketch)}}>Download sketch</button></details>}
    </section></div>
    <section className="card"><h2>From simulation to hardware</h2><p>Match the sketch pin numbers to the physical wiring. Compile an edited sketch in Arduino IDE or Arduino CLI, then paste the new HEX above. The Uno and classic Nano share the 16 MHz ATmega328P model. Floating inputs, resistor currents and electrical damage are outside this simulation.</p></section></>
}
