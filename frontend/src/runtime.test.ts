import {expect,it} from 'vitest'
import {evaluate} from './runtime'

it('runs real JavaScript and exposes no host file or network APIs',async()=>{
  const result=await evaluate('print(2 + 3); print(typeof fetch, typeof require, typeof process, typeof document)')
  expect(result).toEqual({output:['5','undefined undefined undefined undefined'],error:''})
})
it('reports guest exceptions',async()=>{
  const result=await evaluate('throw new Error("learn from this")')
  expect(result.error).toContain('learn from this')
})
it('interrupts a non-terminating exercise',async()=>{
  expect((await evaluate('while (true) {}')).error).toContain('interrupted')
})
