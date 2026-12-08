import {useState} from 'react'
import {Link} from 'react-router-dom'
import {Course,CourseDetail,download,Lesson,Progress} from './api'
import {TryExample} from './try-example'

export function AcademyCatalogue({courses,progress,title}:{courses:Course[];progress:Progress;title:string}) {
  const [filter,setFilter]=useState('')
  const items=courses.filter(course=>course.academy)
  const term=filter.trim().toLowerCase()
  const matches=items.filter(course=>[course.title,course.description,course.academy?.runtime].some(text=>text?.toLowerCase().includes(term)))
  return <section className="mb-6">
    <div className="hero">
      <h1>{title}</h1>
      {title==='Programming Academy'&&<a className="btn mb-3" href="#code-workspace">Open code workspace</a>}
      <p className="muted">Study a tutorial, trace examples, submit checkpoints and complete a practical project.</p>
      <label htmlFor="academy-search">Find a course</label>
      <input id="academy-search" type="search" value={filter} placeholder="Search course names or projects" onChange={event=>setFilter(event.target.value)}/>
      <p aria-live="polite">{matches.length} of {items.length} courses</p>
    </div>
    {matches.length?<div className="grid">
      {matches.map(course=><article className="card" key={course.slug}>
        <h3>{course.academy!.title}</h3>
        <p>{course.description}</p>
        <p className="muted">{course.lesson_count-1} lessons and a project · {course.academy!.runtime}</p>
        {course.slug in progress.courses&&<p>{progress.courses[course.slug]} of {course.lesson_count} complete</p>}
        <Link className="btn primary" to={'/learn/'+course.slug}>{course.slug in progress.courses?'Continue '+course.academy!.title:'Study '+course.academy!.title}</Link>
      </article>)}
    </div>:<p>No courses match your search.</p>}
  </section>
}

export const academySections=['Tutorial','Examples','Exercises','Reference'] as const
export type AcademySection=typeof academySections[number]

export function AcademyPlan({lesson}:{lesson:Lesson}) {
  const plan=lesson.plan!
  return <section className="card mt-4" aria-label="Lesson plan">
    <h3>Lesson plan</h3>
    <p><strong>Goal:</strong> {plan.objective}</p>
    <p><strong>Suggested time:</strong> {plan.minutes} minutes</p>
    <ol className="list-decimal pl-6">{plan.steps.map(step=><li key={step} className="mb-2">{step}</li>)}</ol>
    {plan.path&&<Link className="btn primary mt-3" to={plan.path}>{plan.path.startsWith('/training')?'Open AI Training Studio':'Open Arduino workbench'}</Link>}
  </section>
}

export function AcademyExample({lesson,course}:{lesson:Lesson;course:CourseDetail}) {
  const academy=course.academy!
  const expected=lesson.plan?.expected
  return <>
    <h3>Worked example</h3>
    {lesson.code&&lesson.lab==='javascript'?<TryExample code={lesson.code}/>:lesson.code&&<>
      <p className="muted">Run with {academy.runtime}.</p>
      <pre>{lesson.code}</pre>
      {academy.extension&&<button onClick={()=>download(academy.extension==='java'?'Main.java':academy.extension==='ino'?'Example.ino':'example.'+academy.extension,lesson.code)}>Download example</button>}
    </>}
    {expected&&<p className="mt-3"><strong>Expected result:</strong> {expected}</p>}
  </>
}

export function AcademySupplement({section,course,chooseLesson}:{section:Exclude<AcademySection,'Tutorial'>;course:CourseDetail;chooseLesson:(index:number)=>void}) {
  const academy=course.academy!
  if(section==='Reference')return <section className="card">
    <h2>{academy.title} reference</h2>
    <p>Study the local tutorial first, then use the online source to check syntax, review further examples, or find the full API.</p>
    <a className="btn" href={academy.reference.url} target="_blank" rel="noreferrer">{academy.reference.label} ↗</a>
    <p className="mt-3"><strong>Practice environment:</strong> {academy.runtime}</p>
    <p>External references require internet access.</p>
  </section>
  return <section className="card">
    <h2>{section}</h2>
    {course.lessons.map((lesson,index)=><article className="mt-4 border-t pt-4" key={lesson.title}>
      <h3>{lesson.title}</h3>
      {section==='Examples'?<AcademyExample lesson={lesson} course={course}/>:<>
        <p>{lesson.practical}</p><p><strong>Checkpoint:</strong> {lesson.prompt}</p>
        <button onClick={()=>chooseLesson(index)}>Open tutorial checkpoint</button>
      </>}
    </article>)}
  </section>
}
