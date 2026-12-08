import { avrInstruction, AVRIOPort, AVRTimer, AVRUSART, CPU, portBConfig, portDConfig, timer0Config, timer1Config, timer2Config, usart0Config } from 'avr8js'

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
  serial = ''
  constructor(hex:string) {
    this.cpu = new CPU(loadHex(hex))
    this.portB = new AVRIOPort(this.cpu,portBConfig)
    this.portD = new AVRIOPort(this.cpu,portDConfig)
    for (const config of [timer0Config,timer1Config,timer2Config]) new AVRTimer(this.cpu,config)
    const serial = new AVRUSART(this.cpu,usart0Config,16_000_000)
    serial.onByteTransmit = value => { this.serial = (this.serial + String.fromCharCode(value)).slice(-4000) }
    this.press(false)
  }
  led(pin=13) { return this.portB.pinState(pin - 8) === 1 }
  press(pressed:boolean) { this.portD.setPin(2,!pressed) }
  step(cycles:number) {
    const until = this.cpu.cycles + cycles
    while (this.cpu.cycles < until) {
      avrInstruction(this.cpu)
      this.cpu.tick()
    }
  }
}
