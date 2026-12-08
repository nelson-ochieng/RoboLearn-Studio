import {useEffect,useRef,useState} from 'react'
import {sampleHex,Uno} from './avr'

export function Electronics() {
  const [hex,setHex] = useState(sampleHex)
  const [pin,setPin] = useState(13)
  const [wired,setWired] = useState(true)
  const [running,setRunning] = useState(false)
  const [reading,setReading] = useState<{lit:boolean;cycles:number;serial:string}>()
  const [error,setError] = useState('')
  const engine = useRef<Uno|null>(null)
  function sample() {
    const board = engine.current
    if (!board) return
    board.step(160_000)
    setReading({lit:board.led(pin) && wired,cycles:board.cpu.cycles,serial:board.serial})
  }
  useEffect(()=>{
    if (!running) return
    const timer = window.setInterval(sample,16)
    return ()=>window.clearInterval(timer)
  },[running,pin,wired])
  function start(continuous:boolean) {
    try {
      engine.current ??= new Uno(hex)
      sample()
      setRunning(continuous)
      setError('')
    } catch (problem) {
      setRunning(false)
      setError(String(problem))
    }
  }
  return <><h1>Electronics Laboratory</h1><p>Run Uno firmware on an ATmega328P emulated by AVR8js. Configure the LED signal and use the D2 push button.</p>
    <div className="grid"><section className="card"><h2>Virtual circuit</h2><p>Arduino Uno · LED with series resistor · active-low push button on D2</p>
    <label>LED signal pin<select value={pin} onChange={event=>{setPin(Number(event.target.value));setReading(undefined)}}>{[8,9,10,11,12,13].map(value=><option key={value} value={value}>D{value}</option>)}</select></label>
    <label className="row"><input type="checkbox" checked={wired} onChange={event=>{setWired(event.target.checked);setReading(undefined)}}/>Connect LED ground wire</label>
    <p><span className={'led ' + (reading?.lit ? 'on' : '')}/> {reading ? reading.lit ? 'LED on' : 'LED off' : 'Awaiting firmware execution'}</p>
    <button disabled={!reading} onClick={()=>{engine.current?.press(true);window.setTimeout(()=>engine.current?.press(false),250)}}>Press D2 for 250 ms</button>
    <p className="muted">D{pin} → resistor → LED → {wired ? 'GND' : 'disconnected'}</p>
    </section><section className="card"><h2>Uno firmware</h2><label>Intel HEX<textarea rows={6} maxLength={300_000} value={hex} onChange={event=>{setRunning(false);engine.current=null;setReading(undefined);setHex(event.target.value)}}/></label>
    <div className="row"><button className="primary" onClick={()=>start(true)} disabled={running}>Run</button><button onClick={()=>setRunning(false)} disabled={!running}>Pause</button><button onClick={()=>start(false)} disabled={running}>Step</button><button onClick={()=>{setRunning(false);engine.current=null;setReading(undefined);setError('')}}>Reset CPU</button></div>
    <p aria-live="polite">{reading ? reading.cycles.toLocaleString() + ' AVR cycles executed' : 'Ready'}</p>{error && <p role="alert" className="error">{error}</p>}
    <h3>Serial monitor</h3><pre>{reading?.serial || 'No bytes received.'}</pre></section></div>
    <section className="card"><h2>Physical hardware</h2><p>Use the repository’s Arduino PowerShell script to compile or upload the included Blink sketch. Paste the compiled Uno HEX above for a virtual run.</p></section></>
}
