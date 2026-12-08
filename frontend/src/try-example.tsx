import {useEffect,useRef,useState} from 'react'

export function TryExample({code}:{code:string}) {
  const [source,setSource]=useState(code)
  const [output,setOutput]=useState('')
  const [running,setRunning]=useState(false)
  const worker=useRef<Worker|null>(null)
  const timer=useRef<number|undefined>(undefined)

  useEffect(()=>()=>{window.clearTimeout(timer.current);worker.current?.terminate()},[])
  function run() {
    const engine=new Worker(new URL('./runtime.worker.ts',import.meta.url),{type:'module'})
    worker.current=engine
    setRunning(true)
    setOutput('Running…')
    const finish=(result:string)=>{
      window.clearTimeout(timer.current)
      engine.terminate()
      worker.current=null
      setRunning(false)
      setOutput(result)
    }
    timer.current=window.setTimeout(()=>finish('The example exceeded its time limit.'),5000)
    engine.onmessage=({data}:{data:{output:string[];error:string}})=>finish([...data.output,data.error].filter(Boolean).join('\n')||'No output.')
    engine.onerror=()=>finish('The JavaScript runtime could not start.')
    engine.postMessage(source)
  }
  return <section className="mt-4"><h3>Try the example</h3><label>JavaScript example<textarea rows={6} spellCheck={false} className="font-mono" maxLength={100000} value={source} onChange={event=>setSource(event.target.value)}/></label>
    <div className="row"><button className="primary" onClick={run} disabled={running}>Run example</button><button disabled={running} onClick={()=>{setSource(code);setOutput('')}}>Reset example</button></div>
    {output&&<pre aria-live="polite">{output}</pre>}
  </section>
}
