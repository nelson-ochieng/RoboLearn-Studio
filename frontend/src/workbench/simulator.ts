import {Uno} from '../avr'
import {attachUltrasonic} from '../circuits'
import {Circuit} from './model'
import {analyze} from './netlist'
import {attachLcd} from './lcd'

export function makeSimulation(circuit:Circuit, sensorValue:(id:string)=>number) {
  const initial=analyze(circuit)
  if(!initial.board)throw new Error('Add an Arduino Uno or classic Nano before running firmware.')
  if(initial.errors.size)throw new Error([...initial.errors].join(' '))
  const cpu=new Uno(circuit.hex)
  const board=initial.board
  const echoDrivers=new Set<number>()
  for(const sensor of circuit.parts.filter(part=>part.kind==='sonar')){
    const trigger=initial.digital.get(initial.node(sensor,'TRIG'))?.[0]??null
    const echo=initial.digital.get(initial.node(sensor,'ECHO'))?.[0]??null
    const sonarPower=initial.voltage.get(initial.node(sensor,'VCC'))===5
    const sonarGround=initial.isGrounded(sensor,'GND')
    if(trigger!==null&&echo!==null&&trigger!==echo&&sonarPower&&sonarGround){
      if(echoDrivers.has(echo))throw new Error('Two sensor outputs share an Arduino input.')
      echoDrivers.add(echo)
      attachUltrasonic(cpu,{trigger,echo,sonarPower,sonarGround},()=>sensorValue(sensor.id))
    }
  }
  const displays=new Map<string,()=>string[]>()
  for(const lcd of circuit.parts.filter(part=>part.kind==='lcd')){
    const mapping=['E','RS','D4','D5','D6','D7'].map(pin=>initial.digital.get(initial.node(lcd,pin))?.[0])
    if(initial.fixed(lcd,'VCC')!==5||!initial.isGrounded(lcd,'GND')||!initial.isGrounded(lcd,'RW')||mapping.some(pin=>pin===undefined)||new Set(mapping).size!==mapping.length)continue
    const [enable,select,...dataPins]=mapping as number[]
    displays.set(lcd.id,attachLcd(cpu,enable,select,dataPins))
  }
  const pwm=Array.from({length:14},()=>({since:0,high:false,ticks:0,rising:0,width:0}))
  for(let pin=0;pin<14;pin++)cpu.onOutput(pin,high=>{
    const pulse=pwm[pin]
    if(pulse.high)pulse.ticks+=cpu.cpu.cycles-pulse.since
    if(high)pulse.rising=cpu.cpu.cycles
    else pulse.width=(cpu.cpu.cycles-pulse.rising)/16
    pulse.since=cpu.cpu.cycles
    pulse.high=high
  })
  function step(controls:Circuit,cycles=160_000) {
    const start=cpu.cpu.cycles
    for(const pulse of pwm){pulse.since=start;pulse.ticks=0}
    const net=controls===circuit?initial:analyze(controls)
    const faults=new Set(net.errors)
    const values=new Map(net.voltage)
    for(const pot of controls.parts.filter(part=>part.kind==='pot')){
      const a=net.voltage.get(net.node(pot,'1')),b=net.voltage.get(net.node(pot,'3'))
      const w=net.node(pot,'W')
      if(a!==undefined&&b!==undefined&&!values.has(w))values.set(w,a+(b-a)*pot.value/100)
    }
    const signals=new Map<string,number[]>()
    for(const sensor of controls.parts.filter(part=>part.kind==='tmp36'||part.kind==='pir'||part.kind==='ir')){
      const vcc=net.fixed(sensor,'VCC')
      const powered=sensor.kind==='tmp36'?vcc!==undefined&&vcc>=2.7&&vcc<=5.5:vcc===5
      if(powered&&net.isGrounded(sensor,'GND')){
        const id=net.node(sensor,'OUT')
        const voltage=sensor.kind==='tmp36'?.5+sensor.value*.01:sensor.kind==='ir'?sensor.value*5:sensor.value*3.3
        signals.set(id,[...(signals.get(id)??[]),voltage])
      }
    }
    function read(id:string) {
      const volts=new Set<number>(signals.get(id))
      if(values.has(id))volts.add(values.get(id)!)
      for(const pin of net.digital.get(id)??[]){
        const signal=cpu.pinOutput(pin)
        if(signal!==null)volts.add(signal?5:0)
      }
      if(volts.size>1)faults.add('Driven outputs disagree on a net. Check for a GPIO short to a rail or another output.')
      return volts.values().next().value as number|undefined
    }
    function sync() {
      for(const [id,pins] of net.digital){
        const volts=read(id)
        for(const pin of pins){
          if(!echoDrivers.has(pin))cpu.drivePin(pin,volts===undefined?null:volts>=3?true:volts<=1.5?false:null)
        }
      }
      for(let channel=0;channel<6;channel++)cpu.setAnalogVoltage(channel,read(net.node(board,'A'+channel))??0)
    }
    for(let remaining=cycles;remaining>0&&!faults.size;remaining-=Math.min(20_000,remaining)){
      sync()
      if(!faults.size)cpu.step(Math.min(20_000,remaining))
    }
    sync()
    const lights=Object.fromEntries(net.leds.map(led=>[led.id,net.ledState(led,read)]))
    const elapsed=cpu.cpu.cycles-start
    const duty=Object.fromEntries([3,5,6,9,10,11].map(pin=>{
      const signal=pwm[pin]
      return [pin,elapsed?100*(signal.ticks+(signal.high?cpu.cpu.cycles-signal.since:0))/elapsed:0]
    }))
    const dutyByPin=(pin:number)=>{
      const signal=pwm[pin]
      return elapsed?(signal.ticks+(signal.high?cpu.cpu.cycles-signal.since:0))/elapsed:0
    }
    const actuators:Record<string,string>={}
    for(const servo of controls.parts.filter(part=>part.kind==='servo')){
      const output=net.digital.get(net.node(servo,'SIG'))?.find(pin=>pwm[pin].width>0)
      if(net.fixed(servo,'VCC')!==5||!net.isGrounded(servo,'GND')||output===undefined)continue
      const width=pwm[output].width
      if(width>=900&&width<=2100)actuators[servo.id]='Servo command '+Math.max(0,Math.min(180,Math.round((width-1000)*180/1000)))+'° ('+Math.round(width)+' µs)'
    }
    for(const driver of controls.parts.filter(part=>part.kind==='driver')){
      if(net.fixed(driver,'5V')!==5||net.fixed(driver,'VS')!==6||!net.isGrounded(driver,'GND'))continue
      const enabled=net.fixed(driver,'ENA')===5?1:(net.digital.get(net.node(driver,'ENA'))??[]).reduce((max,pin)=>Math.max(max,dutyByPin(pin)),0)
      const first=(read(net.node(driver,'IN1'))??0)>=3
      const second=(read(net.node(driver,'IN2'))??0)>=3
      for(const motor of controls.parts.filter(part=>part.kind==='motor')){
        const matches=(a:string,b:string)=>net.connected({part:driver.id,pin:a},{part:motor.id,pin:b})
        const normal=matches('OUT1','1')&&matches('OUT2','2'),reverse=matches('OUT1','2')&&matches('OUT2','1')
        if(!normal&&!reverse)continue
        const direction=(Number(first)-Number(second))*(normal?1:-1)
        actuators[motor.id]=!direction||!enabled?'Motor stopped':'Motor '+(direction>0?'forward':'reverse')+' · '+Math.round(enabled*100)+'% PWM command'
      }
    }
    return {serial:cpu.serial,cycles:cpu.cpu.cycles,faults:[...faults],lights,duty,actuators,displays:Object.fromEntries([...displays].map(([id,read])=>[id,read()]))}
  }
  return {step}
}
