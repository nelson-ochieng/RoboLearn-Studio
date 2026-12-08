import { adcConfig, AVRADC, avrInstruction, AVRIOPort, AVRTimer, AVRUSART, CPU, PinState, portBConfig, portDConfig, timer0Config, timer1Config, timer2Config, usart0Config } from 'avr8js'

export const sampleHex = ':08000000259A2D9AFFCF0000A4\n:00000001FF'

export function loadHex(source:string) {
  const flash = new Uint8Array(32768).fill(255)
  let end = false
  let filled = false
  for (const line of source.trim().split(/\r?\n/).filter(Boolean)) {
    if (end || !/^:(?:[0-9a-f]{2}){5,260}$/i.test(line.trim())) throw new Error('Invalid Intel HEX record')
    const bytes = line.trim().slice(1).match(/../g)!.map(pair=>parseInt(pair,16))
    const [count, high, low, type] = bytes
    if (bytes.length !== count + 5 || bytes.reduce((a,b)=>a+b,0) % 256) throw new Error('Intel HEX checksum or length is invalid')
    const offset = high * 256 + low
    const data = bytes.slice(4,-1)
    if (type === 0 && offset + count <= flash.length) {
      flash.set(data,offset)
      filled ||= count > 0
    } else if (type === 1 && count === 0 && offset === 0) end = true
    else if (type === 4 && count === 2 && data.every(value=>value===0)) continue
    else throw new Error('Firmware exceeds Uno flash or uses an unsupported record')
  }
  if (!end || !filled) throw new Error('Firmware requires data and an EOF record')
  const words = new Uint16Array(flash.length/2)
  for (let i=0;i<words.length;i++) words[i] = flash[2*i] | (flash[2*i+1]<<8)
  return words
}

export class Uno {
  readonly cpu:CPU
  private readonly portB:AVRIOPort
  private readonly portD:AVRIOPort
  private readonly adc:AVRADC
  private readonly external=new Map<number,boolean>()
  serial = ''
  constructor(hex:string) {
    this.cpu = new CPU(loadHex(hex))
    this.portB = new AVRIOPort(this.cpu,portBConfig)
    this.portD = new AVRIOPort(this.cpu,portDConfig)
    this.portD.addListener(()=>this.syncInputs(0,7))
    this.portB.addListener(()=>this.syncInputs(8,13))
    this.adc = new AVRADC(this.cpu, adcConfig)
    for (const config of [timer0Config,timer1Config,timer2Config]) new AVRTimer(this.cpu,config)
    const serial = new AVRUSART(this.cpu,usart0Config,16_000_000)
    serial.onByteTransmit = value => { this.serial = (this.serial + String.fromCharCode(value)).slice(-4000) }
  }
  private digitalPin(pin:number) {
    if (!Number.isInteger(pin) || pin < 0 || pin > 13) throw new Error('Invalid digital pin')
    return pin < 8 ? {port:this.portD,bit:pin} : {port:this.portB,bit:pin-8}
  }
  pinOutput(pin:number):boolean|null {
    const {port,bit}=this.digitalPin(pin)
    const state=port.pinState(bit)
    return state===PinState.High?true:state===PinState.Low?false:null
  }
  led(pin=13) { return this.pinOutput(pin)===true }
  private syncInput(pin:number) {
    const {port,bit}=this.digitalPin(pin)
    port.setPin(bit,this.external.get(pin) ?? (port.pinState(bit) === PinState.InputPullUp))
  }
  private syncInputs(first:number,last:number) {
    for(let pin=first;pin<=last;pin++) this.syncInput(pin)
  }
  drivePin(pin:number, value:boolean|null) {
    this.digitalPin(pin)
    if(value===null) this.external.delete(pin)
    else this.external.set(pin,value)
    this.syncInput(pin)
  }
  press(pressed:boolean) { this.drivePin(2, pressed ? false : null) }
  onOutput(pin:number, listener:(high:boolean)=>void) {
    const {port}=this.digitalPin(pin)
    let high=this.led(pin)
    port.addListener(()=>{
      const next=this.led(pin)
      if(next!==high){high=next;listener(high)}
    })
  }
  setAnalogVoltage(channel:number, voltage:number) {
    if (!Number.isInteger(channel) || channel < 0 || channel > 5) throw new Error('Invalid analog channel')
    this.adc.channelValues[channel] = Math.max(0,Math.min(5,voltage))
  }
  step(cycles:number) {
    const until = this.cpu.cycles + cycles
    while (this.cpu.cycles < until) {
      avrInstruction(this.cpu)
      this.cpu.tick()
    }
  }
}
