import {expect,it} from 'vitest'
import {Circuit,parseCircuit,pinsFor,railGroup} from './model'
import {analyze} from './netlist'
import {projectCircuit} from './projects'
import {makeSimulation} from './simulator'

function pin(part:string,pin:string){return {part,pin}}
function run(circuit:Circuit){
  const engine=makeSimulation(circuit,id=>circuit.parts.find(part=>part.id===id)?.value??40)
  let result=engine.step(circuit)
  for(let i=0;i<10;i++)result=engine.step(circuit)
  return result
}

it('models five-hole groups, the centre gap, and isolated split power rails',()=>{
  const circuit=projectCircuit('basic')
  const net=analyze(circuit)
  expect(net.connected(pin('breadboard','A6'),pin('breadboard','E6'))).toBe(true)
  expect(net.connected(pin('breadboard','A6'),pin('breadboard','F6'))).toBe(false)
  expect(net.connected(pin('breadboard','F6'),pin('breadboard','J6'))).toBe(true)
  expect(net.connected(pin('breadboard','T+1'),pin('breadboard','T+25'))).toBe(true)
  expect(net.connected(pin('breadboard','T+1'),pin('breadboard','B+1'))).toBe(false)
  expect(net.connected(pin('breadboard','T+1'),pin('breadboard','T-1'))).toBe(false)
  expect(railGroup('full','T+25')).not.toBe(railGroup('full','T+26'))
  expect(pinsFor('half')).toHaveLength(400)
  expect(pinsFor('full')).toHaveLength(830)
})

it('runs the prepared AVR program through the breadboard and series resistor',()=>{
  const circuit=projectCircuit('basic')
  const result=run(circuit)
  expect(result.faults).toEqual([])
  expect(result.lights.led.amps).toBeCloseTo(3/220)
  circuit.wires.find(wire=>wire.a.pin==='C6')!.a.pin='F6'
  expect(run(circuit).lights.led.fault).toContain('open')
})

it('detects a reversed LED and shorted supplies',()=>{
  const circuit=projectCircuit('basic')
  for(const wire of circuit.wires)for(const terminal of [wire.a,wire.b])if(terminal.part==='led')terminal.pin=terminal.pin==='A'?'K':'A'
  expect(run(circuit).lights.led.fault).toContain('polarity')
  circuit.wires.push({id:'short',a:pin('arduino','5V'),b:pin('arduino','GND'),color:'#f06a75'})
  expect([...analyze(circuit).errors].join()).toContain('Short circuit')
  expect(()=>makeSimulation(circuit,()=>0)).toThrow(/Short circuit/)
})

it('flags incompatible sensor power and firmware-driven shorts',()=>{
  const sensor=projectCircuit('distance')
  sensor.wires.find(wire=>wire.a.pin==='VCC')!.b.pin='3V3'
  expect([...analyze(sensor).errors].join()).toContain('requires 5 V')
  const driven=projectCircuit('basic')
  driven.wires.push({id:'short',a:pin('arduino','D13'),b:pin('arduino','GND'),color:'#f06a75'})
  expect(run(driven).faults.join()).toContain('GPIO short')
})

it('routes a closed switch and a potentiometer voltage to real firmware pins',()=>{
  const button=projectCircuit('button')
  expect(run(button).serial).toContain('Released')
  button.parts.find(part=>part.kind==='button')!.value=1
  expect(run(button).serial).toContain('Pressed')
  expect(run(button).lights.led.amps).toBeGreaterThan(0)
  const analog=projectCircuit('analog')
  expect(run(analog).serial).toContain('512')
  analog.wires.find(wire=>wire.a.pin==='W')!.b.pin='A1'
  expect(run(analog).serial).toMatch(/^0/)
})

it('feeds ultrasonic pulse timing through the selected Arduino terminals',()=>{
  const circuit=projectCircuit('distance')
  circuit.parts.find(part=>part.kind==='sonar')!.value=10
  expect(run(circuit).serial).toMatch(/(?:9\.[5-9]|10\.[0-5]) cm/)
  expect(run(circuit).lights.led.amps).toBeGreaterThan(0)
  circuit.wires=circuit.wires.filter(wire=>wire.a.pin!=='ECHO')
  expect(run(circuit).serial).toContain('No echo')
})

it('round trips circuit files and rejects invalid endpoints and values',()=>{
  const circuit=projectCircuit('analog')
  expect(parseCircuit(JSON.stringify(circuit))).toEqual(circuit)
  circuit.wires[0].b.pin='A99'
  expect(()=>parseCircuit(JSON.stringify(circuit))).toThrow(/jumper/)
})

it('uses TMP36 and PIR pin voltages as real AVR inputs',()=>{
  const temperature=projectCircuit('temperature')
  temperature.parts.find(part=>part.kind==='tmp36')!.value=40
  const heat=run(temperature)
  expect(heat.serial).toMatch(/39\.[0-9] C|40\.[0-9] C/)
  expect(heat.lights.led.amps).toBeGreaterThan(0)
  const motion=projectCircuit('motion')
  expect(run(motion).serial).toContain('No motion')
  motion.parts.find(part=>part.kind==='pir')!.value=1
  expect(run(motion).serial).toContain('Motion detected')
})

it('observes firmware PWM, H-bridge direction and servo pulses',()=>{
  const motor=projectCircuit('motor')
  expect(run(motor).actuators.motor).toMatch(/Motor forward · (4[5-9]|5[0-5])% PWM/)
  motor.parts.find(part=>part.kind==='button')!.value=1
  expect(run(motor).actuators.motor).toMatch(/Motor reverse · (4[5-9]|5[0-5])% PWM/)
  const servo=projectCircuit('servo')
  expect(run(servo).actuators.servo).toMatch(/Servo command [0-4]°/)
  servo.parts.find(part=>part.kind==='button')!.value=1
  expect(run(servo).actuators.servo).toMatch(/Servo command (179|180)°/)
})

it('decodes the LCD display from AVR GPIO enable and data pulses',()=>{
  const lcd=projectCircuit('lcd')
  lcd.parts.find(part=>part.kind==='tmp36')!.value=35
  expect(run(lcd).displays.lcd[0]).toMatch(/Temp:\s+(34|35) C/)
  lcd.wires=lcd.wires.filter(wire=>wire.a.pin!=='E')
  expect(run(lcd).displays.lcd).toBeUndefined()
})

it('cycles three independently wired traffic lamps',()=>{
  const circuit=projectCircuit('traffic')
  const engine=makeSimulation(circuit,()=>0)
  expect(engine.step(circuit,160000).lights.light0.amps).toBeGreaterThan(0)
  expect(engine.step(circuit,4_900_000).lights.light1.amps).toBeGreaterThan(0)
  expect(engine.step(circuit,4_900_000).lights.led.amps).toBeGreaterThan(0)
})

it('executes both robot controllers and the smart home sketch',()=>{
  const obstacle=projectCircuit('obstacle')
  obstacle.parts.find(part=>part.kind==='sonar')!.value=10
  const near=run(obstacle)
  expect(near.serial).toContain('Steer left')
  expect(near.actuators['left-motor']).toBe('Motor stopped')
  expect(near.actuators['right-motor']).toContain('forward')
  const line=projectCircuit('line')
  line.parts.find(part=>part.id==='ir0')!.value=1
  const following=run(line)
  expect(following.serial).toContain('Steer left')
  expect(following.actuators['left-motor']).not.toBe(following.actuators['right-motor'])
  const home=projectCircuit('home')
  expect(run(home).lights.led.amps).toBe(0)
  home.parts.find(part=>part.kind==='pir')!.value=1
  const occupied=run(home)
  expect(occupied.serial).toContain('Occupied')
  expect(occupied.lights.led.amps).toBeGreaterThan(0)
})

it('rejects overvoltage and reports an LED with a missing current limiter',()=>{
  const powered=projectCircuit('motor')
  powered.wires.push({id:'overvolt',a:pin('motorSupply','+'),b:pin('arduino','A2'),color:'#f06a75'})
  expect([...analyze(powered).errors].join()).toContain('A2 exceeds')
  const led=projectCircuit('basic')
  led.wires=led.wires.filter(wire=>wire.a.part!=='resistor'&&wire.b.part!=='resistor')
  led.wires.push({id:'no-limiter',a:pin('arduino','D13'),b:pin('led','A'),color:'#f06a75'})
  expect(run(led).lights.led.fault).toContain('current-limiting resistor')
})
