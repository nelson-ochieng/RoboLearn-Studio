import {expect,it} from 'vitest'
import {Uno} from './avr'
import {applyInputs,presets,readIndicator,startingWiring,Wiring} from './circuits'

function run(board:Uno,wiring:Wiring,pressed=false,voltage=0) {
  for(let tick=0;tick<12;tick++){
    applyInputs(board,wiring,pressed,voltage)
    board.step(160_000)
  }
}

it('executes the compiled switch sketch and responds only on its wired pin',()=>{
  const board=new Uno(presets.button.hex)
  const wiring=startingWiring('button')
  run(board,wiring)
  expect(readIndicator(board,wiring)).toBe(false)
  expect(board.serial).toContain('Released')
  run(board,wiring,true)
  expect(readIndicator(board,wiring)).toBe(true)
  expect(board.serial).toContain('Pressed')
  const rewired=new Uno(presets.button.hex)
  run(rewired,{...wiring,button:3},true)
  expect(readIndicator(rewired,wiring)).toBe(false)
  run(board,wiring)
  expect(readIndicator(board,wiring)).toBe(false)
  expect(readIndicator(board,{...wiring,ledGround:false})).toBe(false)
})

it('runs the compiled ADC sketch and only reads voltage connected to A0',()=>{
  const wiring=startingWiring('analog')
  const board=new Uno(presets.analog.hex)
  run(board,wiring,false,1.25)
  expect(board.serial).toContain('256')
  expect(readIndicator(board,wiring)).toBe(false)
  run(board,wiring,false,2.5)
  expect(board.serial).toContain('512')
  expect(readIndicator(board,wiring)).toBe(true)
  run(board,wiring,false,5)
  expect(board.serial).toContain('1023')
  const rewired=new Uno(presets.analog.hex)
  run(rewired,{...wiring,wiper:1},false,5)
  expect(readIndicator(rewired,wiring)).toBe(false)
})

it('lets firmware time a real simulated Echo pulse and detect disconnected wiring',async()=>{
  const {attachUltrasonic}=await import('./circuits')
  const wiring=startingWiring('distance')
  const board=new Uno(presets.distance.hex)
  let target=10
  attachUltrasonic(board,wiring,()=>target)
  run(board,wiring)
  expect(board.serial).toMatch(/(?:9\.[5-9]|10\.[0-5]) cm/)
  expect(readIndicator(board,wiring)).toBe(true)
  target=40
  run(board,wiring)
  expect(board.serial).toMatch(/(?:39\.[5-9]|40\.[0-5]) cm/)
  expect(readIndicator(board,wiring)).toBe(false)
  const disconnected=new Uno(presets.distance.hex)
  attachUltrasonic(disconnected,{...wiring,echo:null},()=>10)
  run(disconnected,wiring)
  expect(disconnected.serial).toContain('No echo')
})
