export const parts = {
  uno: {label:'Arduino Uno', pins:['5V','3V3','GND',...Array.from({length:14},(_,i)=>'D'+i),...Array.from({length:6},(_,i)=>'A'+i)], size:[296,108]},
  nano: {label:'Arduino Nano (classic)', pins:['5V','3V3','GND',...Array.from({length:14},(_,i)=>'D'+i),...Array.from({length:6},(_,i)=>'A'+i),'A6','A7'], size:[296,108]},
  half: {label:'Half breadboard', pins:[], size:[418,199]},
  full: {label:'Full breadboard', pins:[], size:[814,199]},
  resistor: {label:'Resistor', pins:['1','2'], size:[110,58]},
  led: {label:'LED', pins:['A','K'], size:[110,58]},
  button: {label:'Push button', pins:['1','2'], size:[110,58]},
  pot: {label:'Potentiometer', pins:['1','W','3'], size:[144,58]},
  sonar: {label:'HC-SR04', pins:['VCC','TRIG','ECHO','GND'], size:[148,58]},
  tmp36: {label:'TMP36 temperature', pins:['VCC','OUT','GND'], size:[150,58]},
  ir: {label:'Digital IR module', pins:['VCC','OUT','GND'], size:[150,58]},
  pir: {label:'PIR motion module', pins:['VCC','OUT','GND'], size:[150,58]},
  lcd: {label:'HD44780 LCD 16×2', pins:['VCC','GND','RS','E','RW','D4','D5','D6','D7'], size:[320,58]},
  servo: {label:'5 V hobby servo', pins:['VCC','SIG','GND'], size:[150,58]},
  driver: {label:'L298N channel A', pins:['VS','5V','GND','ENA','IN1','IN2','OUT1','OUT2'], size:[294,58]},
  motor: {label:'DC motor', pins:['1','2'], size:[110,58]},
  supply6: {label:'6 V motor supply', pins:['+','−'], size:[126,58]},
  supply3: {label:'3.3 V supply', pins:['+','−'], size:[110,58]},
  supply5: {label:'5 V supply', pins:['+','−'], size:[110,58]},
} satisfies Record<string,{label:string;pins:string[];size:number[]}>

export type Kind=keyof typeof parts
export type Part={id:string;kind:Kind;x:number;y:number;rotation:number;value:number}
export type Terminal={part:string;pin:string}
export type Wire={id:string;a:Terminal;b:Terminal;color:string}
export type Circuit={parts:Part[];wires:Wire[];hex:string;sketch:string}
export const key=(terminal:Terminal)=>terminal.part+':'+terminal.pin
export const rows=(kind:Kind)=>kind==='full'?63:30
export const isBreadboard=(kind:Kind)=>kind==='full'||kind==='half'
export const isController=(kind:Kind)=>kind==='uno'||kind==='nano'
export const initialValue=(kind:Kind)=>(stateControls[kind]?.initial??0)
export const stateControls:Partial<Record<Kind,{label:string;unit:string;min:number;max:number;initial:number}>>={
  resistor:{label:'Resistance',unit:'Ω',min:1,max:1e6,initial:220},
  button:{label:'Hold push button',unit:'',min:0,max:1,initial:0},
  pot:{label:'Potentiometer position',unit:'%',min:0,max:100,initial:50},
  sonar:{label:'Target distance',unit:'cm',min:2,max:400,initial:40},
  tmp36:{label:'Ambient temperature',unit:'°C',min:-40,max:125,initial:25},
  ir:{label:'Detect reflective surface',unit:'',min:0,max:1,initial:0},
  pir:{label:'Simulate motion',unit:'',min:0,max:1,initial:0},
}
export const palette=['#f06a75','#708299','#55dba9','#66a9fa','#ffd166','#bc8df7']
export function terminalPositions(kind:Kind) {
  if(!isBreadboard(kind)) return parts[kind].pins.map((pin,i)=>({pin,x:15+(i%(isController(kind)?9:12))*(isController(kind)?32:34),y:isController(kind)?39+Math.floor(i/9)*27:38}))
  const result:{pin:string;x:number;y:number}[]=[]
  for(let i=0;i<rows(kind);i++){
    for(const [j,bank] of Array.from('ABCDEFGHIJ').entries()){
      result.push({pin:bank+(i+1),x:32+i*12,y:64+j*10+(j>=5?14:0)})
    }
  }
  const railHoles=kind==='full'?50:25
  for(let i=0;i<railHoles;i++){
    const x=32+(i+Math.floor(i/5)+(i>=25?2:0))*12
    for(const [rail,y] of [['T+',31],['T-',43],['B+',179],['B-',191]] as const) {
      result.push({pin:rail+(i+1),x,y})
    }
  }
  return result
}
const positions=new Map(Object.keys(parts).map(kind=>[kind,terminalPositions(kind as Kind)]))
export const pinsFor=(kind:Kind)=>positions.get(kind)!
export function railGroup(kind:Kind,pin:string) {
  const rail=/^([TB][+-])(\d+)$/.exec(pin)
  if(rail)return rail[1]+(kind==='full'&&Number(rail[2])>25?' right':' left')
  return (pin[0]>='F'?'lower':'upper')+pin.slice(1)
}
export function position(part:Part,pin:string) {
  const point=pinsFor(part.kind).find(item=>item.pin===pin)!
  const [w,h]=parts[part.kind].size
  const theta=part.rotation*Math.PI/180
  const x=point.x-w/2,y=point.y-h/2
  return {x:part.x+w/2+x*Math.cos(theta)-y*Math.sin(theta),y:part.y+h/2+x*Math.sin(theta)+y*Math.cos(theta)}
}

export function parseCircuit(text:string):Circuit {
  if(text.length>500000)throw new Error('Circuit file exceeds 500 KB')
  const data=JSON.parse(text)
  if(!data||!Array.isArray(data.parts)||data.parts.length>32||!Array.isArray(data.wires)||data.wires.length>128||
    typeof data.hex!=='string'||data.hex.length>300000||typeof data.sketch!=='string'||data.sketch.length>40000)throw new Error('Invalid circuit file')
  const ids=new Map<string,Kind>()
  for(const part of data.parts){
    if(!part||typeof part.id!=='string'||!/^[-\w]{1,64}$/.test(part.id)||ids.has(part.id)||!Object.hasOwn(parts,part.kind)||
      ![part.x,part.y].every(number=>Number.isFinite(number)&&Math.abs(number)<=5000)||![0,90,180,270].includes(part.rotation)||!Number.isFinite(part.value)||
      (stateControls[part.kind as Kind]&&(part.value<stateControls[part.kind as Kind]!.min||part.value>stateControls[part.kind as Kind]!.max))||
      ((part.kind==='button'||part.kind==='pir'||part.kind==='ir')&&![0,1].includes(part.value)))throw new Error('Invalid component')
    ids.set(part.id,part.kind)
  }
  function valid(end:Terminal) {
    if(!end||!ids.has(end.part))return false
    const kind=ids.get(end.part)!
    return pinsFor(kind).some(item=>item.pin===end.pin)
  }
  const wires=new Set<string>()
  for(const wire of data.wires){
    if(!wire||typeof wire.id!=='string'||!/^[-\w]{1,64}$/.test(wire.id)||wires.has(wire.id)||!palette.includes(wire.color)||
      !valid(wire.a)||!valid(wire.b)||key(wire.a)===key(wire.b))throw new Error('Invalid jumper wire')
    wires.add(wire.id)
  }
  return data
}
