import {lazy,Suspense,useEffect,useState,FormEvent} from 'react'
import {Link,NavLink,Route,Routes,useNavigate,useParams} from 'react-router-dom'
import {Award,BookOpen,Bot,Boxes,Calculator,Code2,Cpu,FlaskConical,FolderGit2,Home,Settings as Gear,Target,UserRound} from 'lucide-react'
import {api,Course,CourseDetail,download,local,Progress,Project,store,User} from './api'
import {Electronics} from './electronics'
import {Workbench} from './workbench/bench'
import {TryExample} from './try-example'
import {AcademyCatalogue,AcademyExample,AcademyPlan,AcademySection,academySections,AcademySupplement} from './academy'
import {isRoboticsModule,ModulePractical,RoboticsProgramme} from './robotics-programme'
import {Engineering,Maths,Training,Tutor} from './studios'

const Programming=lazy(()=>import('./editor').then(module=>({default:module.Programming})))
const empty:Progress={courses:{},certificates:[],history:[]}
const levels=['Explorer','Creator','Builder','Engineer','Specialist','Innovator']
const links=[
  ['Dashboard','/',Home],['Learning paths','/learn',BookOpen],['Programming academy','/programming',Code2],
  ['Electronics laboratory','/electronics',Cpu],['Robotics laboratory','/robotics',Bot],['AI academy','/ai',BookOpen],
  ['AI training studio','/training',FlaskConical],['Mathematics and science','/math',Calculator],
  ['Engineering studio','/engineering',Boxes],['Projects','/projects',FolderGit2],['Challenges','/challenges',Target],
  ['My portfolio','/portfolio',UserRound],['Achievements','/achievements',Award],['Settings','/settings',Gear],
] as const

export function App() {
  const [user,setUser]=useState<User|null>(null)
  const [progress,setProgress]=useState(empty)
  const [courses,setCourses]=useState<Course[]>(()=>local('catalogue',[]))
  const [theme,setTheme]=useState(()=>local('theme','dark'))
  const [message,setMessage]=useState('')
  const navigate=useNavigate()
  useEffect(()=>{
    api<User>('/me').then(setUser).catch(()=>{})
    api<Course[]>('/courses').then(data=>{setCourses(data);store('catalogue',data)}).catch(error=>setMessage(String(error)))
  },[])
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{store('theme',theme)}catch(error){setMessage(String(error))}},[theme])
  async function refresh() {
    try {setProgress(await api<Progress>('/progress'))}
    catch (error) {setMessage(String(error))}
  }
  useEffect(()=>{
    if (user) {
      refresh()
      if (user.preferences.theme) setTheme(user.preferences.theme)
    } else setProgress(empty)
  },[user])
  async function signOut() {
    try {await api('/auth/logout','POST');setUser(null);setMessage('');navigate('/')}
    catch (error) {setMessage(String(error))}
  }
  const enrolled=courses.filter(course=>course.slug in progress.courses)
  const next=enrolled.find(course=>progress.courses[course.slug]<course.lesson_count)
  const recommended=courses.find(course=>course.track===user?.preferences.interest&&!(course.slug in progress.courses))
  return <div className="layout"><aside className="sidebar"><Link className="brand" to="/"><Bot size={27}/>RoboLearn Studio</Link>
    <nav aria-label="Main navigation">{links.map(([name,path,Icon])=><NavLink key={path} to={path} end={path==='/'}><Icon size={17}/>{name}</NavLink>)}
    {user && user.role!=='student' && <NavLink to="/staff"><Gear size={17}/>Teaching and admin</NavLink>}</nav></aside>
    <main><div className="top"><span className="muted">Technology learning workspace</span><div className="row">{user ? <><span>{user.name}</span><button onClick={signOut}>Sign out</button></> : <Link className="btn" to="/account">Sign in</Link>}</div></div>
    {message&&<p className="notice" role="status">{message}</p>}
    <Suspense fallback={<p role="status">Loading studio…</p>}><Routes>
      <Route path="/" element={<><div className="hero"><p className="eyebrow">RoboLearn Studio</p><h1>{user?'Welcome, '+user.name:'Build your next skill'}</h1><p>Learn. Code. Build. Simulate. Train. Innovate.</p><div className="row"><Link className="btn primary" to={next?'/learn/'+next.slug:'/learn'}>{next?'Continue '+next.title:'Explore learning paths'}</Link><Link className="btn" to="/programming">Open code workspace</Link></div></div>
      <div className="grid"><div className="card"><span className="tag">Courses enrolled</span><h2>{enrolled.length}</h2></div><div className="card"><span className="tag">Lessons completed</span><h2>{Object.values(progress.courses).reduce((a,b)=>a+b,0)}</h2></div><div className="card"><span className="tag">Certificates earned</span><h2>{progress.certificates.length}</h2></div></div>
      <h2>{recommended?'Recommended for you':'Choose a learning path'}</h2><Catalogue courses={recommended?[recommended,...courses.filter(course=>course.slug!==recommended.slug).slice(0,2)]:courses.slice(0,3)} progress={progress}/></>}/>
      <Route path="/learn" element={<><h1>Learning paths</h1><p>Complete course assessments to unlock courses that list them as prerequisites.</p><Catalogue courses={courses} progress={progress}/></>}/>
      <Route path="/learn/:slug" element={<CoursePage user={user} progress={progress} refresh={refresh}/>}/>
      <Route path="/account" element={<Account onLogin={value=>{setUser(value);navigate('/')}}/>}/>
      <Route path="/programming" element={<><AcademyCatalogue title="Programming Academy" courses={courses.filter(c=>c.track==='programming')} progress={progress}/><Programming user={user}/></>}/>
      <Route path="/electronics/workbench" element={<Workbench/>}/>
      <Route path="/electronics" element={<><Link className="btn primary mb-4" to="/electronics/workbench">Open breadboard workbench</Link><Electronics/><Catalogue courses={courses.filter(c=>c.track==='electronics')} progress={progress}/></>}/>
      <Route path="/robotics" element={<><RoboticsProgramme courses={courses} progress={progress}/><div id="drive-lab"><Engineering key="robot" robot/></div><Catalogue courses={courses.filter(c=>c.track==='robotics'&&!isRoboticsModule(c))} progress={progress}/></>}/>
      <Route path="/ai" element={<><AcademyCatalogue title="AI Academy" courses={courses.filter(c=>c.track==='ai')} progress={progress}/><Tutor user={user}/></>}/>
      <Route path="/training" element={<Training user={user}/>}/>
      <Route path="/math" element={<><Maths/><Catalogue courses={courses.filter(c=>c.track==='math')} progress={progress}/></>}/>
      <Route path="/engineering" element={<><Engineering key="engineering"/><Catalogue courses={courses.filter(c=>c.track==='engineering')} progress={progress}/></>}/>
      <Route path="/projects" element={<Activities/>}/>
      <Route path="/challenges" element={<Activities challenge/>}/>
      <Route path="/portfolio" element={<Portfolio user={user}/>}/>
      <Route path="/achievements" element={<Achievements user={user} progress={progress} courses={courses}/>}/>
      <Route path="/settings" element={<Preferences user={user} onChange={setUser} theme={theme} setTheme={setTheme}/>}/>
      <Route path="/staff" element={<Staff user={user} onUpdate={()=>api<Course[]>('/courses').then(setCourses)}/>}/>
      <Route path="*" element={<><h1>Page unavailable</h1><Link to="/">Return to dashboard</Link></>}/>
    </Routes></Suspense></main></div>
}

function Catalogue({courses,progress}:{courses:Course[];progress:Progress}) {
  return courses.length?<div className="grid">{courses.map(course=><article className="card" key={course.slug}>
    <span className="tag">{course.level_title??levels[course.level-1]} · {course.lesson_count} lessons</span><h3>{course.title}</h3><p>{course.description}</p>
    {course.slug in progress.courses && <p className="muted">{progress.courses[course.slug]} of {course.lesson_count} complete</p>}
    <Link className="btn" to={'/learn/'+course.slug}>{course.slug in progress.courses?'Open course':'View course'}</Link>
  </article>)}</div>:<p className="muted">No courses are available in this view.</p>
}

function Account({onLogin}:{onLogin:(user:User)=>void}) {
  const [mode,setMode]=useState('login')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError('')
    try {onLogin(await api<User>('/auth/'+mode,'POST',Object.fromEntries(new FormData(event.currentTarget))))}
    catch (problem) {setError(String(problem))}
    finally {setBusy(false)}
  }
  return <><h1>{mode==='login'?'Sign in':'Create your account'}</h1><form onSubmit={submit} className="card stack max-w-lg">
    {mode==='register'&&<label>Your name<input name="name" required maxLength={100} autoComplete="name"/></label>}
    <label>Email<input name="email" type="email" required autoComplete="email"/></label>
    <label>Password<input name="password" type="password" minLength={12} maxLength={128} required autoComplete={mode==='register'?'new-password':'current-password'}/></label>
    {error&&<p role="alert" className="error">{error}</p>}
    <div className="row"><button className="primary" disabled={busy}>{mode==='login'?'Sign in':'Create account'}</button><button type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?'Register':'Use existing account'}</button></div>
    <p className="muted">For password recovery, ask the local installation owner to reset the password.</p>
  </form></>
}

function CoursePage({user,progress,refresh}:{user:User|null;progress:Progress;refresh:()=>Promise<void>}) {
  const {slug}=useParams()
  const [course,setCourse]=useState<CourseDetail>()
  const [selected,setSelected]=useState<number|null>(null)
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const [topic,setTopic]=useState<number|null>(null)
  const [section,setSection]=useState<AcademySection>('Tutorial')
  useEffect(()=>{
    setCourse(undefined);setSelected(null);setTopic(null);setSection('Tutorial');setNotice('')
    let active=true
    api<CourseDetail>('/courses/'+slug).then(value=>{if(active)setCourse(value)}).catch(error=>{
      const cached=local<CourseDetail|undefined>('course-'+slug,undefined)
      if(active) {setCourse(cached);setNotice(cached?'Showing a downloaded lesson pack. Assessments require the local API.':String(error))}
    })
    return ()=>{active=false}
  },[slug])
  const cursor=slug?progress.courses[slug]:undefined
  const index=Math.min(topic??cursor??0,(course?.lesson_count??1)-1)
  const labLinks:Record<string,string>={digital:'/electronics',button:'/electronics?project=button',analog:'/electronics?project=analog',distance:'/electronics?project=distance',drive:'/robotics'}
  function openTopic(next:number) {setTopic(next);setSection('Tutorial');setSelected(null);setNotice('')}
  const lesson=course?.lessons[index]
  async function action(grade:boolean) {
    if (!course) return
    setBusy(true);setNotice('')
    try {
      if (grade) {
        const result=await api<{passed:boolean}>(`/courses/${slug}/lessons/${index}/answer`,'POST',{option:lesson?.review?0:selected})
        setNotice(result.passed?(lesson?.review?'Topic marked as studied.':'Correct. Progress saved.'):'Try again after reviewing the lesson.')
        if(result.passed){setSelected(null);setTopic(null)}
      } else await api('/courses/'+slug+'/enrol','POST')
      await refresh()
    } catch(error) {setNotice(String(error))}
    finally {setBusy(false)}
  }
  if(!course||!lesson)return <p role="status">{notice||'Loading course…'}</p>
  const finished=cursor===course.lesson_count
  return <><h1>{course.title}</h1>{course.programme&&<p><Link to="/robotics">Robotics curriculum</Link> · Level {course.level} · {course.level_title}</p>}<p>{course.description}</p><div className="row">
    {cursor===undefined&&(user?<button className="primary" disabled={busy} onClick={()=>action(false)}>Enrol</button>:<Link to="/account" className="btn">Sign in to enrol</Link>)}
    <button onClick={()=>{try{store('course-'+slug,course);setNotice('Lesson pack saved on this device.')}catch(error){setNotice(String(error))}}}>Save for offline use</button>
    <button onClick={()=>download(course.slug+'.json',JSON.stringify(course,null,2),'application/json')}>Download lessons</button></div>
    {!!course.prerequisites.length&&<p>Prerequisites: {course.prerequisites.map(required=><Link key={required} className="mr-2" to={'/learn/'+required}>{required}</Link>)}</p>}
    {notice&&<p role="status" className="notice">{notice}</p>}
    {course.academy&&<nav className="row" aria-label="Course sections">{academySections.map(name=><button key={name} aria-pressed={section===name} className={section===name?'primary':''} onClick={()=>setSection(name)}>{name}</button>)}</nav>}
    <div className="tutorial-layout">
      <aside className="card tutorial-topics"><h2>Course topics</h2><nav aria-label="Course topics">
        {course.lessons.map((item,i)=><button type="button" key={i} aria-current={i===index?'step':undefined} onClick={()=>openTopic(i)}><span>{course.programme?item.title:`${i+1}. ${item.title}`}</span>{cursor!==undefined&&i<cursor&&<span aria-label="Passed">✓</span>}</button>)}
      </nav></aside>
      <div className="stack">{course.academy&&section!=='Tutorial'?<AcademySupplement section={section} course={course} chooseLesson={openTopic}/>:<article className="card">
        <div className="row tutorial-pager">
          <button disabled={index===0||busy} onClick={()=>openTopic(index-1)}>Previous lesson</button>
          <span className="muted">{index+1} of {course.lesson_count}</span>
          <button disabled={index+1===course.lesson_count||busy} onClick={()=>openTopic(index+1)}>Next lesson</button>
        </div>
        <h2>{lesson.title}</h2><p>{lesson.body}</p>
        {course.academy&&lesson.plan&&<AcademyPlan lesson={lesson}/>}
        {course.academy&&lesson.plan?<AcademyExample key={course.slug+index} course={course} lesson={lesson}/>:!lesson.guide&&lesson.code&&lesson.lab==='javascript'?<TryExample key={course.slug+index} code={lesson.code}/>:!lesson.guide&&lesson.code&&<><h3>Example</h3><pre>{lesson.code}</pre></>}
        {lesson.guide?<ModulePractical guide={lesson.guide} code={lesson.code}/>:<section className="mt-4"><h3>{lesson.review?'Check your understanding':'Practical exercise'}</h3><p>{lesson.practical}</p>
          {lesson.lab&&labLinks[lesson.lab]&&<div className="row"><Link className="btn primary" to={labLinks[lesson.lab]}>Open practical lab</Link>
            {['digital','button','analog','distance'].includes(lesson.lab)&&<Link className="btn" to={'/electronics/workbench?project='+(lesson.lab==='digital'?'basic':lesson.lab)}>Build on the breadboard</Link>}</div>}
        </section>}
        <section className="mt-4"><h3>{lesson.review?'Study progress':'Knowledge check'}</h3>
          {cursor===undefined&&<p>Enrol to track your progress through this module.</p>}
          {cursor!==undefined&&index>cursor&&<p>Complete the earlier checkpoints to unlock grading for this topic.</p>}
          {cursor!==undefined&&index<cursor&&<p>{lesson.review?'Topic studied.':'Checkpoint passed.'}</p>}
          {cursor!==undefined&&index===cursor&&(lesson.review?<button className="primary" disabled={busy} onClick={()=>action(true)}>Mark this topic as studied</button>:<fieldset className="choices"><legend>{lesson.prompt}</legend>{lesson.choices.map((choice,id)=><label key={id}><input type="radio" name="choice" checked={selected===id} onChange={()=>setSelected(id)}/>{choice}</label>)}<button className="primary" disabled={busy||selected===null} onClick={()=>action(true)}>Check answer</button></fieldset>)}
        </section>
        {finished&&<div className="row"><Link to="/achievements">Download course certificate</Link>{course.module&&course.module<30&&<Link className="btn primary" to={'/learn/robotics-module-'+String(course.module+1).padStart(2,'0')}>Next module</Link>}</div>}
      </article>}<Tutor user={user} course={slug}/></div>
    </div></>
}

const briefs=[
  ['Wheel travel calculator','Explorer','Use circumference and turns to calculate distance. Check the result for one rotation and compare it with the mathematics calculator.','/programming'],
  ['Arduino signal lab','Explorer','Run the Uno firmware. Change the LED connection and explain which outputs correspond to real AVR pin states.','/electronics'],
  ['Differential-drive chassis','Builder','Compare straight movement and turns. Record both wheel speeds, justify the turning direction, and test the Webots controller.','/robotics'],
  ['Predict a score','Creator','Use the sample dataset to compare linear regression and a tree under an identical split. Document the errors and one improvement.','/training'],
]
function Activities({challenge=false}:{challenge?:boolean}) {
  return <><h1>{challenge?'Challenges':'Projects'}</h1><div className="grid">{briefs.map(([name,level,brief,to])=><article className="card" key={name}><span className="tag">{level}</span><h2>{name}</h2><p>{brief}</p>{challenge&&<p>Write down your prediction, then record what the lab measured.</p>}<Link className="btn" to={to}>Open workspace</Link></article>)}</div></>
}

function Portfolio({user}:{user:User|null}) {
  const [projects,setProjects]=useState<Project[]>([])
  const [error,setError]=useState('')
  const navigate=useNavigate()
  useEffect(()=>{if(user)api<Project[]>('/projects').then(setProjects).catch(problem=>setError(String(problem)))},[user])
  return <><h1>My portfolio</h1>{!user?<Link to="/account">Sign in to view your saved projects</Link>:!projects.length&&<p>Save a code project from the Programming Academy to add it here.</p>}{error&&<p role="alert">{error}</p>}
    <div className="grid">{projects.map(project=><article className="card" key={project.id}><h2>{project.title}</h2><p>{project.language} · {Object.keys(project.files).length} files</p>
      <div className="row"><button onClick={()=>{try{store('coding-project',project);navigate('/programming')}catch(problem){setError(String(problem))}}}>Open project</button><button onClick={()=>download('project-'+project.id+'.json',JSON.stringify(project,null,2),'application/json')}>Export</button>{project.repository&&<a href={project.repository}>GitHub repository</a>}</div></article>)}</div></>
}

function Achievements({user,progress,courses}:{user:User|null;progress:Progress;courses:Course[]}) {
  const [code,setCode]=useState('')
  const [result,setResult]=useState('')
  const title=(slug:string)=>courses.find(course=>course.slug===slug)?.title??slug
  async function verify(event:FormEvent) {
    event.preventDefault()
    try {
      const data=await api<{name:string;course:string;issued:string}>('/certificates/'+encodeURIComponent(code.trim()))
      setResult(`${data.name} completed ${data.course}. Issued ${data.issued.slice(0,10)}.`)
    } catch(error) {setResult(String(error))}
  }
  return <><h1>Achievements</h1><div className="grid"><section className="card"><h2>Certificates</h2>{!progress.certificates.length&&<p>{user?'Finish a course’s assessed lessons to earn a certificate.':'Sign in to view earned certificates.'}</p>}
  {progress.certificates.map(item=><div key={item.code}><p>{title(item.course)} · {item.issued.slice(0,10)}</p><a className="btn" href={'/api/certificates/'+item.code+'/pdf'}>Download PDF</a></div>)}</section>
  <form className="card stack" onSubmit={verify}><h2>Verify a certificate</h2><label>Verification ID<input required value={code} onChange={e=>setCode(e.target.value)}/></label><div><button>Verify</button></div>{result&&<p role="status">{result}</p>}</form></div>
  <section className="card"><h2>Assessment history</h2>{!progress.history.length&&<p>No attempts yet.</p>}{progress.history.map((item,i)=><p key={i}>{title(item.course)} · Lesson {item.lesson+1} · {item.score?'Passed':'Retry'} · {item.when.slice(0,10)}</p>)}</section></>
}

function Preferences({user,onChange,theme,setTheme}:{user:User|null;onChange:(user:User)=>void;theme:string;setTheme:(theme:string)=>void}) {
  const [notes,setNotes]=useState(()=>local('notes',''))
  const [status,setStatus]=useState('')
  async function change(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {onChange(await api<User>('/me','PUT',{...Object.fromEntries(new FormData(event.currentTarget)),theme}));setStatus('Profile saved.')}
    catch(error) {setStatus(String(error))}
  }
  return <><h1>Settings</h1><div className="grid"><section className="card stack"><h2>Display and notes</h2><label>Theme<select value={theme} onChange={e=>setTheme(e.target.value)}><option value="dark">Dark</option><option value="light">Light</option></select></label>
  <label>Offline notes<textarea rows={7} maxLength={40000} value={notes} onChange={e=>setNotes(e.target.value)}/></label><div className="row"><button onClick={()=>{try{store('notes',notes);setStatus('Notes saved on this device.')}catch(error){setStatus(String(error))}}}>Save notes</button><button onClick={()=>download('robolearn-notes.txt',notes)}>Download</button></div></section>
  {user&&<form className="card stack" onSubmit={change} key={user.id}><h2>Learning preferences</h2><label>Display name<input name="name" required defaultValue={user.name}/></label><label>Preferred track<select name="interest" defaultValue={user.preferences.interest??'programming'}>{['programming','electronics','robotics','ai','math','engineering'].map(track=><option key={track}>{track}</option>)}</select></label><div><button>Save profile</button></div></form>}</div>
  {status&&<p role="status">{status}</p>}</>
}

const exampleCourse={slug:'wheel-lab',title:'Wheel lab',description:'Use the circumference to predict distance.',track:'robotics',level:1,objectives:['Compute wheel travel.'],prerequisites:[],lessons:[{title:'One wheel rotation',body:'Distance equals circumference multiplied by the number of rotations for a rolling wheel.',code:'distance = 2 * 3.14159 * radius * turns',practical:'Calculate distance for a wheel whose radius is 4 cm.',prompt:'Which term represents wheel size?',choices:['Radius','Turns'],answer:0}]}
function Staff({user,onUpdate}:{user:User|null;onUpdate:()=>Promise<void>}) {
  const [draft,setDraft]=useState(JSON.stringify(exampleCourse,null,2))
  const [status,setStatus]=useState('')
  const [panel,setPanel]=useState<{users:User[];counts:Record<string,number>}>()
  async function load() {
    try {setPanel(await api('/admin'))}
    catch(error) {setStatus(String(error))}
  }
  useEffect(()=>{if(user?.role==='administrator')load()},[user?.role])
  async function publish(event:FormEvent) {
    event.preventDefault()
    try {await api('/staff/courses','POST',JSON.parse(draft));setStatus('Course published.');await onUpdate();if(panel)await load()}
    catch(error) {setStatus(String(error))}
  }
  async function role(id:number,value:string) {
    try {await api('/admin/users/'+id+'/'+value,'PUT');await load();setStatus('Role updated.')}
    catch(error) {setStatus(String(error))}
  }
  if(!user||user.role==='student')return <p>Sign in as an instructor or administrator to manage learning content.</p>
  return <><h1>Teaching and administration</h1><div className="grid"><form className="card stack" onSubmit={publish}><h2>Publish a course</h2><label>Course definition (JSON)<textarea rows={18} required value={draft} onChange={e=>setDraft(e.target.value)}/></label><div><button className="primary">Publish course</button></div></form>
  {panel&&<section className="card"><h2>Activity totals</h2>{Object.entries(panel.counts).map(([key,value])=><p key={key}>{key.replaceAll('_',' ')} · {value}</p>)}<h2>User roles</h2>{panel.users.map(account=><label className="mt-2" key={account.id}>{account.name} ({account.email})<select disabled={account.id===user.id} value={account.role} onChange={e=>role(account.id,e.target.value)}>{['student','instructor','administrator'].map(value=><option key={value}>{value}</option>)}</select></label>)}</section>}</div>{status&&<p role="status">{status}</p>}</>
}
