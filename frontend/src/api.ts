export type User = {id:number; name:string; email:string; role:string; preferences:{theme?:string;interest?:string}}
export type Academy = {title:string; runtime:string; extension:string; reference:{label:string;url:string}; project:string}
export type LessonPlan = {objective:string;minutes:number;expected:string;path:string|null;steps:string[]}
export type Course = {slug:string; title:string; description:string; track:string; level:number; lesson_count:number; objectives:string[]; prerequisites:string[]; programme?:string; module?:number; level_title?:string; academy?:Academy}
export type PracticalGuide = {title:string;materials:string;steps:string[];expected:string;troubleshoot:string;mode:string;path:string|null;walkthrough:string[]}
export type Lesson = {title:string; body:string; code:string; practical:string; prompt:string; choices:string[]; lab?:string|null; review?:boolean; guide?:PracticalGuide; plan?:LessonPlan}
export type CourseDetail = Course & {lessons:Lesson[]}
export type Progress = {courses:Record<string,number>; history:{course:string; lesson:number; score:number; when:string}[];certificates:{course:string;code:string;issued:string}[]}
export type Project = {id:number;title:string;language:string;files:Record<string,string>;repository:string}

export async function api<T>(url:string, method='GET', data?:unknown):Promise<T> {
  const response = await fetch('/api' + url,{method,cache:'no-store', headers:data === undefined ? {} : {'Content-Type':'application/json'},body:data === undefined ? undefined : JSON.stringify(data)})
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : Array.isArray(error.detail)
      ? error.detail.map((item:{msg:string}) => item.msg).join('. ') : 'The local API is unavailable. Check the backend.')
  }
  return response.status === 204 ? undefined as T : response.json()
}

export function local<T>(key:string, fallback:T):T {
  try { return JSON.parse(localStorage.getItem('robo-' + key) ?? 'null') ?? fallback }
  catch { return fallback }
}

export function store(key:string, value:unknown) {
  try { localStorage.setItem('robo-' + key, JSON.stringify(value)) }
  catch { throw new Error('Browser storage is unavailable or full.') }
}

export function download(name:string, content:string, type='text/plain') {
  const url = URL.createObjectURL(new Blob([content], {type}))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
