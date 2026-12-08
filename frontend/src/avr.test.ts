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

it.skipIf(!process.env.ROBO_UNO_TEST_HEX)('runs the Arduino CLI Blink build and receives its UART output',async()=>{
  const {readFileSync}=await import('node:fs')
  const board=new Uno(readFileSync(process.env.ROBO_UNO_TEST_HEX!,'utf8'))
  board.step(160_000)
  expect(board.led()).toBe(true)
  board.step(600_000)
  expect(board.serial).toContain('LED high')
  board.step(8_000_000)
  expect(board.led()).toBe(false)
})
