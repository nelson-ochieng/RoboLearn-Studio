import {Uno} from '../avr'

/** HD44780 write-only 4-bit command subset, with 16 columns and two rows. */
export function attachLcd(cpu:Uno,enable:number,select:number,dataPins:number[]) {
  const text=Array.from({length:128},()=> ' ')
  let address=0, initialized=false, displayOn=false, increment=1
  let high:number|undefined
  cpu.onOutput(enable,signal=>{
    if(signal)return
    const nibble=dataPins.reduce((value,pin,bit)=>value+(cpu.led(pin)?1<<bit:0),0)
    if(!initialized){
      if(!cpu.led(select)&&nibble===2)initialized=true
      return
    }
    if(high===undefined){high=nibble;return}
    const value=16*high+nibble
    high=undefined
    if(cpu.led(select)){
      text[address]=value>=32&&value<=126?String.fromCharCode(value):' '
      address=(address+increment+128)%128
    }else if(value&0x80)address=value&0x7f
    else if(value===1){text.fill(' ');address=0}
    else if(value===2)address=0
    else if((value&0xf8)===8)displayOn=Boolean(value&4)
    else if((value&0xfc)===4)increment=value&2?1:-1
  })
  return ()=>displayOn?[text.slice(0,16).join(''),text.slice(64,80).join('')]:['','']
}
