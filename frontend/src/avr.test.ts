import {expect,it} from 'vitest'
import {loadHex,sampleHex,Uno} from './avr'

it('executes real AVR instructions and updates the D13 pin',()=>{
  const board=new Uno(sampleHex)
  expect(board.led()).toBe(false)
  board.step(50)
  expect(board.led()).toBe(true)
  expect(board.led(12)).toBe(false)
  expect(board.cpu.cycles).toBeGreaterThanOrEqual(50)
})
it('rejects bad checksums, missing EOF, and trailing records',()=>{
  expect(()=>loadHex(sampleHex.replace('259A','249A'))).toThrow(/checksum/)
  expect(()=>loadHex(sampleHex.split('\n')[0])).toThrow(/EOF/)
  expect(()=>loadHex(sampleHex+'\n:00000001FF')).toThrow()
})
