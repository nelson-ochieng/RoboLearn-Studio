import {useState} from 'react'
import Editor, {loader} from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import TypeScriptWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'
import HtmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
import CssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker'
import {api, download, local, Project, store, User} from './api'

Object.assign(globalThis, {MonacoEnvironment:{getWorker:(_:string, label:string) => {
  if (label === 'typescript' || label === 'javascript') return new TypeScriptWorker()
  if (label === 'html') return new HtmlWorker()
  if (label === 'css') return new CssWorker()
  return new EditorWorker()
}}})
loader.config({monaco})

const languages = [
  ['JavaScript','javascript','js'],['Python','python','py'],['TypeScript','typescript','ts'],
  ['Java','java','java'],['C','c','c'],['C++','cpp','cpp'],['C#','csharp','cs'],['PHP','php','php'],
  ['Go','go','go'],['Rust','rust','rs'],['Kotlin','kotlin','kt'],['Swift','swift','swift'],
  ['Dart','dart','dart'],['Ruby','ruby','rb'],['R','r','r'],['SQL','sql','sql'],['HTML','html','html'],
  ['CSS','css','css'],['Bash','shell','sh'],['PowerShell','powershell','ps1'],
  ['Arduino C/C++','cpp','ino'],['MicroPython','python','py'],
]
const sample = 'function wheelTravel(radius, revolutions) {\n  return (2 * Math.PI * radius * revolutions).toFixed(2);\n}\nprint(wheelTravel(4, 1));'
const checks = [[4,1,'25.13'],[3,2,'37.70'],[8,0,'0.00']] as const
const fresh:Project = {id:0,title:'Wheel travel',language:'JavaScript',files:{'main.js':sample},repository:''}

export function Programming({user}:{user:User|null}) {
  const [draft,setDraft] = useState(() => local('coding-project',fresh))
  const [filename,setFilename] = useState(Object.keys(draft.files)[0])
  const [newName,setNewName] = useState('')
  const [feedback,setFeedback] = useState('')
  const [output,setOutput] = useState('')
  const [busy,setBusy] = useState(false)
  const mode = languages.find(entry => entry[0] === draft.language) ?? languages[0]
  const source = draft.files[filename] ?? ''
  function update(next:Project) {
    setDraft(next)
    try { store('coding-project', next) }
    catch (error) { setFeedback(String(error)) }
  }
  function addFile() {
    if (!/^[\w-]+(?:[.][\w-]+)*$/.test(newName) || newName.length > 80 || Object.hasOwn(draft.files,newName) || Object.keys(draft.files).length >= 20) {
      setFeedback('Use a new filename without folders. A project can hold up to 20 files.')
      return
    }
    update({...draft,files:{...draft.files,[newName]:''}})
    setFilename(newName)
    setNewName('')
  }
  function run(check=false) {
    setBusy(true)
    setOutput('Running JavaScript…')
    const worker = new Worker(new URL('./runtime.worker.ts',import.meta.url), {type:'module'})
    const done = (message:string) => {
      clearTimeout(timer)
      worker.terminate()
      setOutput(message)
      setBusy(false)
    }
    const timer = setTimeout(() => done('Worker exceeded the 5-second deadline.'), 5000)
    worker.onerror = () => done('Could not start the JavaScript worker.')
    worker.onmessage = ({data}:{data:{output:string[];error:string}}) => {
      const result = data.output.join('\n')
      const assessment = check && !data.error ? '\n\n' + (data.output.slice(-checks.length).every((value,index)=>value===checks[index][2]) && data.output.length>=checks.length ? 'Exercise passed for all three inputs.' : 'Expected 25.13, 37.70 and 0.00 for (4, 1), (3, 2) and (8, 0).') : ''
      done((result + (data.error ? '\n' + data.error : '') + assessment).trim() || 'Completed without output.')
    }
    worker.postMessage(check ? source + checks.map(([radius,turns])=>'\nprint(wheelTravel('+radius+', '+turns+'));').join('') : source)
  }
  async function save() {
    if (!user) return
    try {
      update(await api<Project>('/projects/' + draft.id,'PUT',draft))
      setFeedback('Saved to your portfolio.')
    } catch (error) { setFeedback(String(error)) }
  }
  return <><h2 id="code-workspace">Code workspace</h2><p className="muted">Edit and run JavaScript in an isolated browser worker. Other languages provide editing and source export. Only the active JavaScript file runs.</p>
    <div className="card"><div className="row"><label>Project title<input value={draft.title} maxLength={100} onChange={event=>update({...draft,title:event.target.value})}/></label>
      <label>Language<select value={draft.language} onChange={event=>update({...draft,language:event.target.value})}>{languages.map(([name])=><option key={name}>{name}</option>)}</select></label>
      <label>GitHub repository<input placeholder="https://github.com/owner/repo" value={draft.repository} onChange={event=>update({...draft,repository:event.target.value})}/></label></div>
      <div className="row"><label>Active file<select value={filename} onChange={event=>setFilename(event.target.value)}>{Object.keys(draft.files).map(name=><option key={name}>{name}</option>)}</select></label>
      <label>New filename<input placeholder={'notes.' + mode[2]} value={newName} onChange={event=>setNewName(event.target.value)}/></label><button onClick={addFile}>Add file</button></div>
      <div className="editor"><Editor height="340px" path={filename} language={mode[1]} value={source} theme="vs-dark" options={{minimap:{enabled:false},automaticLayout:true,tabSize:2,ariaLabel:'Source code'}} onChange={value=>update({...draft,files:{...draft.files,[filename]:value ?? ''}})}/></div>
      <div className="row"><button className="primary" disabled={busy || mode[0] !== 'JavaScript'} onClick={()=>run()}>Run active file</button><button onClick={()=>download(filename,source)}>Download file</button><button onClick={()=>download('robolearn-project.json',JSON.stringify(draft,null,2),'application/json')}>Export project</button><button onClick={()=>{update(fresh);setFilename('main.js');setOutput('');setFeedback('Restored the sample in the local draft.')}}>Reset to sample</button>{user && <button onClick={save}>Save to portfolio</button>}</div>
      {feedback && <p role="status">{feedback}</p>}
      <h2>Output</h2><pre aria-live="polite">{output || 'Run a file to see output.'}</pre>
    </div>
    <div className="card mt-4"><h2>Wheel travel exercise</h2><p>Implement <code>wheelTravel(radius, revolutions)</code> and return the distance rounded to two decimal places. The checker runs three inputs.</p>
      <button disabled={busy || mode[0] !== 'JavaScript'} onClick={()=>run(true)}>Check exercise</button></div>
  </>
}
