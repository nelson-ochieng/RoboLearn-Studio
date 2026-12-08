import buttonSketch from '../../labs/arduino/ButtonLamp/ButtonLamp.ino?raw'
import analogSketch from '../../labs/arduino/AnalogAlarm/AnalogAlarm.ino?raw'
import buttonFirmware from './firmware/ButtonLamp.hex?raw'
import analogFirmware from './firmware/AnalogAlarm.hex?raw'
import distanceSketch from '../../labs/arduino/DistanceAlarm/DistanceAlarm.ino?raw'
import distanceFirmware from './firmware/DistanceAlarm.hex?raw'
import {sampleHex,Uno} from './avr'

export const presets = {
  basic: {title:'Digital output', sketch:'', hex:sampleHex},
  button: {title:'Button-controlled lamp', sketch:buttonSketch, hex:buttonFirmware},
  analog: {title:'Potentiometer threshold alarm', sketch:analogSketch, hex:analogFirmware},
  distance: {title:'Ultrasonic distance alarm', sketch:distanceSketch, hex:distanceFirmware},
}

export type Preset = keyof typeof presets
export type Wiring = {
  led:number | null
  ledGround:boolean
  button:number | null
  buttonGround:boolean
  wiper:number | null
  potPower:boolean
  potGround:boolean
  trigger:number | null
  echo:number | null
  sonarPower:boolean
  sonarGround:boolean
}

export function startingWiring(preset:Preset):Wiring {
  return {
    led:13,ledGround:true,button:preset==='button'||preset==='basic'?2:null,buttonGround:preset==='button'||preset==='basic',
    wiper:preset==='analog'?0:null,potPower:preset==='analog',potGround:preset==='analog',
    trigger:preset==='distance'?7:null,echo:preset==='distance'?6:null,sonarPower:preset==='distance',sonarGround:preset==='distance',
  }
}

export function applyInputs(board:Uno, wiring:Wiring, pressed:boolean, voltage:number) {
  if (wiring.button !== null) board.drivePin(wiring.button,pressed && wiring.buttonGround ? false : null)
  if (wiring.wiper !== null) board.setAnalogVoltage(wiring.wiper, wiring.potPower && wiring.potGround ? voltage : 0)
}

export function readIndicator(board:Uno, wiring:Wiring) {
  return wiring.led !== null && wiring.ledGround && board.led(wiring.led)
}

/** HC-SR04 timing model with ideal wires and a single stationary target. */
export function attachUltrasonic(board:Uno,wiring:Pick<Wiring,'trigger'|'echo'|'sonarPower'|'sonarGround'>,target:()=>number) {
  const {trigger,echo,sonarPower,sonarGround}=wiring
  if(trigger===null||echo===null||trigger===echo||!sonarPower||!sonarGround)return
  board.drivePin(echo,false)
  let pulseStart:number|undefined
  let busy=false
  board.onOutput(trigger,high=>{
    if(high){pulseStart=board.cpu.cycles;return}
    if(pulseStart===undefined||board.cpu.cycles-pulseStart<160||busy)return
    const centimetres=target()
    if(centimetres<2||centimetres>400)return
    const roundTripCycles=Math.round(2*centimetres/.0343*16)
    busy=true
    board.cpu.addClockEvent(()=>{
      board.drivePin(echo,true)
      board.cpu.addClockEvent(()=>{
        board.drivePin(echo,false)
        busy=false
      },roundTripCycles)
    },3200)
  })
}
