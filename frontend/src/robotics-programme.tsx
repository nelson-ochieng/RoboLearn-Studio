import {useEffect} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {roboticsProjects} from './robotics-projects'
import type {Course,PracticalGuide,Progress} from './api'

export const isRoboticsModule=(course:Course)=>course.programme==='robotics-curriculum'

export function RoboticsProgramme({courses,progress}:{courses:Course[];progress:Progress}) {
  const {hash}=useLocation()
  useEffect(()=>{
    if(hash==='#drive-lab')document.getElementById('drive-lab')?.scrollIntoView()
  },[hash])
  const modules=courses.filter(isRoboticsModule).sort((a,b)=>a.module!-b.module!)
  if(!modules.length)return null
  const completed=modules.filter(module=>progress.courses[module.slug]===module.lesson_count)
  const current=modules.find(module=>progress.courses[module.slug]!==module.lesson_count)
  return <section className="mb-6" aria-labelledby="robotics-programme">
    <div className="card mb-4">
      <h1 id="robotics-programme">Robotics &amp; Coding Curriculum</h1>
      <p>Start with robot fundamentals, then progress through Arduino, sensors, robot construction, advanced control and a capstone.</p>
      <p>{completed.length} of {modules.length} modules complete</p>
      {current&&<Link className="btn primary" to={'/learn/'+current.slug}>{completed.length||current.slug in progress.courses?'Continue the curriculum':'Start Module 1'}</Link>}
      <a className="btn ml-2" href="#drive-lab">Open drive lab</a>
    </div>
    {[...new Set(modules.map(module=>module.level))].map(level=>{
      const group=modules.filter(module=>module.level===level)
      return <section className="card mb-3" key={level}>
        <h2>Level {level} · {group[0].level_title}</h2>
        <ol className="stack">
          {group.map(module=><li className="row" key={module.slug}>
            <Link to={'/learn/'+module.slug}>{module.title}</Link>
            <span className="muted">{progress.courses[module.slug]===module.lesson_count?'Complete':module.lesson_count-1+' topics + practical and checkpoint'}</span>
          </li>)}
        </ol>
      </section>
    })}
    <details className="card mt-4">
      <summary>Browse the 25 curriculum projects</summary>
      <ol className="stack mt-4">{roboticsProjects.map(([title,module,project,mode,task])=><li key={title}>
        <h3>{title}</h3><p className="muted">{mode}</p><p>{task}</p>
        <div className="row"><Link to={'/learn/robotics-module-'+String(module).padStart(2,'0')}>Study Module {module}</Link>
          {project&&<Link className="btn" to={'/electronics/workbench?project='+project}>Open project</Link>}</div>
      </li>)}</ol>
    </details>
  </section>
}

export function ModulePractical({guide,code}:{guide:PracticalGuide;code:string}) {
  return <section className="mt-4">
    <h3>{guide.title}</h3><p className="muted">{guide.mode}</p>
    <h4 className="font-semibold">What you need</h4><p>{guide.materials}</p>
    <h4 className="font-semibold">Follow these steps</h4>
    <ol className="list-decimal pl-6">{guide.steps.map(step=><li className="mb-2" key={step}>{step}</li>)}</ol>
    {guide.path&&<Link className="btn primary my-2" to={guide.path}>Open {guide.mode==='AVR firmware workbench'?'breadboard project':'drive lab'}</Link>}
    {code&&<><h4 className="font-semibold">Source sketch</h4><pre>{code}</pre>
      <h4 className="font-semibold">How the code works</h4>
      <ul className="list-disc pl-6">{guide.walkthrough.map(line=><li className="mb-2" key={line}>{line}</li>)}</ul></>}
    <h4 className="font-semibold">Expected result</h4><p>{guide.expected}</p>
    <h4 className="font-semibold">If your result is different</h4><p>{guide.troubleshoot}</p>
  </section>
}
