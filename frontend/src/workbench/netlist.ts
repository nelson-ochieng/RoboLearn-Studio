import {Circuit,isBreadboard,isController,key,Part,pinsFor,railGroup,Terminal} from './model'

type Source={terminal:Terminal;volts:number}
export function analyze(circuit:Circuit) {
  const parents=new Map<string,string>()
  function root(id:string):string {
    const next=parents.get(id)
    if(next===undefined||next===id)return id
    const result=root(next)
    parents.set(id,result)
    return result
  }
  function short(a:Terminal,b:Terminal) {parents.set(root(key(a)),root(key(b)))}
  for(const part of circuit.parts){
    if(isBreadboard(part.kind)){
      const groups=new Map<string,Terminal>()
      for(const {pin} of pinsFor(part.kind)){
        const endpoint={part:part.id,pin}
        const group=railGroup(part.kind,pin)
        const existing=groups.get(group)
        if(existing)short(endpoint,existing)
        else groups.set(group,endpoint)
      }
    }
    if(part.kind==='button'&&part.value===1)short({part:part.id,pin:'1'},{part:part.id,pin:'2'})
  }
  for(const wire of circuit.wires)short(wire.a,wire.b)
  const node=(part:Part,pin:string)=>root(key({part:part.id,pin}))
  const connected=(a:Terminal,b:Terminal)=>root(key(a))===root(key(b))
  const board=circuit.parts.find(part=>isController(part.kind))
  const sources:Source[]=[]
  for(const part of circuit.parts){
    const add=(pin:string,volts:number)=>sources.push({terminal:{part:part.id,pin},volts})
    if(isController(part.kind)){add('5V',5);add('3V3',3.3);add('GND',0)}
    if(part.kind==='supply3'||part.kind==='supply5'||part.kind==='supply6'){add('+',part.kind==='supply3'?3.3:part.kind==='supply6'?6:5);add('−',0)}
  }
  const voltage=new Map<string,number>()
  const errors=new Set<string>()
  const warnings=new Set<string>()
  for(const {terminal,volts} of sources){
    const id=root(key(terminal))
    if(voltage.has(id)&&voltage.get(id)!==volts)errors.add('Short circuit: different supply voltages share a net.')
    voltage.set(id,volts)
  }
  if(circuit.parts.filter(part=>isController(part.kind)).length>1)errors.add('The simulator supports one controller per circuit.')
  const digital=new Map<string,number[]>()
  if(board)for(let pin=0;pin<14;pin++){
    const n=node(board,'D'+pin)
    digital.set(n,[...(digital.get(n)??[]),pin])
  }
  if(board?.kind==='nano'&&circuit.wires.some(wire=>[wire.a,wire.b].some(end=>end.part===board.id&&['A6','A7'].includes(end.pin))))warnings.add('Nano A6 and A7 are labelled for wiring practice. Their ADC channels are outside this emulator.')
  if(board)for(const pin of pinsFor(board.kind).map(point=>point.pin).filter(pin=>/^[DA]\d+$/.test(pin))){
    const volts=voltage.get(node(board,pin))
    if(volts!==undefined&&(volts<0||volts>5))errors.add(pin+' exceeds the Arduino 0–5 V signal range.')
  }
  const leds=circuit.parts.filter(part=>part.kind==='led')
  const resistors=circuit.parts.filter(part=>part.kind==='resistor')
  const fixed=(part:Part,pin:string)=>voltage.get(node(part,pin))
  const isGrounded=(part:Part,pin:string)=>fixed(part,pin)===0&&(!board||node(part,pin)===node(board,'GND'))
  const requirements={tmp36:{pin:'VCC',min:2.7,max:5.5},pir:{pin:'VCC',min:5,max:5},ir:{pin:'VCC',min:5,max:5},servo:{pin:'VCC',min:5,max:5},lcd:{pin:'VCC',min:5,max:5},driver:{pin:'5V',min:5,max:5}}
  for(const part of circuit.parts){
    if(Object.hasOwn(requirements,part.kind)){
      const spec=requirements[part.kind as keyof typeof requirements]
      const volts=fixed(part,spec.pin)
      if(volts!==undefined&&(volts<spec.min||volts>spec.max))errors.add(part.kind.toUpperCase()+' has an incompatible supply voltage.')
      if(volts===undefined||!isGrounded(part,'GND'))warnings.add(part.kind.toUpperCase()+' requires power and a common ground.')
    }
    if(part.kind==='driver'){
      const volts=fixed(part,'VS')
      if(volts!==6)warnings.add('The motor model expects a 6 V supply at L298N VS.')
    }
    if(part.kind==='sonar'){
      const power=fixed(part,'VCC'),ground=fixed(part,'GND')
      if(power!==undefined&&power!==5)errors.add('HC-SR04 VCC requires 5 V in this model.')
      if(ground!==undefined&&ground!==0)errors.add('HC-SR04 GND must connect to ground.')
      if(power===undefined||!isGrounded(part,'GND'))warnings.add('HC-SR04 needs both 5 V and ground.')
      if(!digital.has(node(part,'TRIG'))||!digital.has(node(part,'ECHO')))warnings.add('HC-SR04 needs separate TRIG and ECHO signals.')
      if(node(part,'TRIG')===node(part,'ECHO'))errors.add('HC-SR04 TRIG and ECHO are shorted together.')
    }
    if(part.kind==='pot'&&(fixed(part,'1')===undefined||fixed(part,'3')===undefined))warnings.add('Connect both ends of the potentiometer to defined voltages.')
  }
  function series(from:string) {
    for(const resistor of resistors){
      const one=node(resistor,'1'),two=node(resistor,'2')
      if(one===two)continue
      if(one===from)return {node:two,ohms:resistor.value}
      if(two===from)return {node:one,ohms:resistor.value}
    }
    return {node:from,ohms:0}
  }
  function ledState(led:Part, read:(net:string)=>number|undefined) {
    const anode=node(led,'A'),cathode=node(led,'K')
    const plus=series(anode),minus=series(cathode)
    if(plus.node===cathode||minus.node===anode||anode===cathode)return {amps:0,fault:'LED legs share a net or are bridged.'}
    const a=read(plus.node),b=read(minus.node)
    if(a===undefined||b===undefined)return {amps:0,fault:'LED path is open or lacks a driven output.'}
    if(b>a)return {amps:0,fault:'LED polarity is reversed.'}
    if(a-b<=2)return {amps:0,fault:''}
    const ohms=plus.ohms+minus.ohms
    if(!ohms)return {amps:0,fault:'LED needs a series current-limiting resistor.'}
    const amps=(a-b-2)/ohms
    return {amps,fault:amps>.02?'Estimated LED current exceeds 20 mA.':''}
  }
  return {node,connected,board,voltage,digital,errors,warnings,leds,ledState,fixed,isGrounded}
}
