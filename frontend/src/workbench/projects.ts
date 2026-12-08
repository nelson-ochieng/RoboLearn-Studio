import {presets} from '../circuits'
import {firmware} from './firmware'
import {Circuit,initialValue,Kind,palette,Terminal} from './model'

const pin=(part:string,value:string):Terminal=>({part,pin:value})
export const projects = {
  basic:{title:'LED through a breadboard',build:'Connect D13 to A6. Connect C6 through a 220 Ω resistor to A10. Connect the LED anode to E10, its cathode to A14, and ground C14.',expected:'The LED lights after firmware runs. Moving the resistor lead to the far side of the centre channel opens the circuit.',check:'Why does F6 fail to connect to A6?'},
  button:{title:'Button-controlled LED',build:'Connect one button terminal to D2 and the other to GND. Keep the LED and series resistor connected to D13.',expected:'The LED lights only while the button is pressed. Serial prints Pressed or Released.',check:'Why does a pressed button read LOW?'},
  analog:{title:'Potentiometer threshold alarm',build:'Connect potentiometer terminal 1 to GND, W to A0 and terminal 3 to 5V. Keep the LED and resistor connected to D13.',expected:'The LED lights at half travel. Serial reports ADC counts from 0 to 1023.',check:'Why does the reading change if you swap the outer terminals?'},
  traffic:{title:'Three-output traffic lights',build:'Wire three LEDs, each with its own 220 Ω series resistor, to D11, D12 and D13, and connect each return to GND.',expected:'The outputs alternate in order. Serial prints the active pin number.',check:'What changes when you swap the D11 and D13 jumper wires?'},
  temperature:{title:'Temperature monitoring',build:'Wire the TMP36 to 5V and GND, and OUT to A0. Keep the indicator on D13.',expected:'Serial reports degrees Celsius. The LED turns on around 30 °C.',check:'Why does an ADC reading change in steps even when the voltage changes smoothly?'},
  motion:{title:'Motion detector alarm',build:'Wire PIR OUT to D2 and connect VCC and GND. Keep the LED on D13.',expected:'Enable the motion control and look for Motion detected in serial. The LED turns on.',check:'Which pin is the input and which is the alarm output?'},
  servo:{title:'Servo-controlled barrier',build:'Wire servo signal to D9. Use a separate 5 V supply for the servo and connect its ground to Arduino GND. Connect a button between D2 and GND.',expected:'The pulse changes from about 1000 µs to 2000 µs when the button is held. The servo command changes from 0 to 180°.',check:'Why must the servo supply and the Arduino share a reference ground?'},
  motor:{title:'L298N direction and PWM',build:'Connect IN1 to D7, IN2 to D8, ENA to D5 and motor leads to OUT1 and OUT2. Use separate 6 V motor power at VS, a 5 V logic supply, and common ground. Follow your specific module manual for regulator and enable jumpers.',expected:'The motor command is roughly 50% PWM. Holding the D2 button reverses direction. Swapping the motor leads also reverses direction.',check:'What does the enable duty cycle change, and what changes direction?'},
  lcd:{title:'LCD temperature display',build:'Connect LCD VCC to 5V; GND and RW to ground. Wire E to D11, RS to D12, and D4–D7 to D4–D7. Connect TMP36 OUT to A0. On physical builds set V0 contrast with a potentiometer and follow the display backlight specification.',expected:'The first line of the LCD displays the measured TMP36 temperature.',check:'Why does this circuit need two four-bit transfers for each character?'},
  obstacle:{title:'Obstacle-avoiding robot controller',build:'Use two driver channels with common ground and 6 V motor power. Left ENA/IN1/IN2 go to D5/D7/D8. Right goes to D6/D9/D10. Ultrasonic TRIG is D11 and ECHO is D12.',expected:'Both motors drive above 20 cm. A near obstacle stops the left motor so a physical chassis would steer left. No echo stops both motors.',check:'How could you test for a failed sensor before allowing the robot to move?'},
  line:{title:'Line-following robot controller',build:'Left IR OUT goes to D2, right OUT to D3. Wire each sensor to 5V and GND. Left ENA/IN1/IN2 go to D5/D7/D8 and right goes to D6/D9/D10. Use 6 V motor power and common ground.',expected:'With both sensors active the commands match. With only one active the motors take different duty cycles. With both inactive the commands stop.',check:'What changes if your IR module uses active-low output?'},
  home:{title:'Smart home monitoring',build:'Wire PIR OUT to D2, TMP36 OUT to A0, and the sensor supplies to 5V and GND. Keep the LED on D13 through its series resistor.',expected:'The light activates for motion or high temperature. The serial monitor reports both observations.',check:'Test all four combinations of motion and temperature. Which cases light the LED?'},
  distance:{title:'Ultrasonic distance meter',build:'Connect TRIG to D7, ECHO to D6, VCC to 5V and GND to GND. Keep the LED and resistor connected to D13.',expected:'Serial reports distance. The LED lights under 20 cm. Disconnect ECHO to test No echo.',check:'Why does the sketch divide the round-trip travel time by two?'},
}

export const troubleshooting:Record<keyof typeof projects,string>={
  basic:'If the LED stays dark, trace D13 to the anode through the resistor. Check that the ground jumper lands on the cathode strip.',
  button:'If serial always shows Released, check D2 and the switch ground. Check continuity across the switch while pressed.',
  analog:'If readings stay at zero, check the wiper reaches A0 and compare both end terminals with the supply labels.',
  distance:'If serial says No echo, check VCC, GND and the TRIG/ECHO pin assignments. Swapping the two signals prevents a valid response.',
  traffic:'If two LEDs light together, check their resistors lead to different outputs and the anodes do not share a strip.',
  temperature:'If serial reports around −50 °C, check that OUT reaches A0 and that the TMP36 has power and a common ground.',
  motion:'If motion never reaches serial, check PIR OUT-to-D2 continuity. Verify the active polarity of a physical PIR module.',
  servo:'If no command appears, check the common ground and D9. A fixed HIGH level is not a repeated control pulse.',
  motor:'If both directions stop, check VS, logic 5V, and common ground. Inspect the D5 duty reading and the two input jumpers.',
  lcd:'If the display stays blank, check E and RS, then ensure D4 through D7 are in order and RW is grounded.',
  obstacle:'If both motors stop, inspect the ultrasonic serial output first. The sketch deliberately stops on a missing echo.',
  line:'Use the two reflection switches one at a time. If the robot would steer the wrong way, check the left and right sensor and driver assignments.',
  home:'Use serial to isolate each sensor. Test motion at room temperature, then heat without motion, before combining the inputs.',
}

export function projectCircuit(project:keyof typeof projects):Circuit {
  const code={...presets,...firmware}[project]
  const circuit:Circuit={parts:[],wires:[],hex:code.hex,sketch:code.sketch||
    'void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); }'}
  function add(id:string,kind:Kind,x:number,y:number){circuit.parts.push({id,kind,x,y,rotation:0,value:initialValue(kind)})}
  function wire(a:Terminal,b:Terminal,color=0){circuit.wires.push({id:'w'+circuit.wires.length,a,b,color:palette[color]})}
  add('arduino','uno',30,35)
  add('breadboard','half',30,222)
  add('resistor','resistor',340,36)
  add('led','led',355,122)
  wire(pin('arduino','D13'),pin('breadboard','A6'),3)
  wire(pin('breadboard','C6'),pin('resistor','1'),3)
  wire(pin('resistor','2'),pin('breadboard','A10'),4)
  wire(pin('breadboard','E10'),pin('led','A'),4)
  wire(pin('led','K'),pin('breadboard','A14'),1)
  wire(pin('breadboard','C14'),pin('arduino','GND'),1)
  if(project==='traffic')for(const [i,pinNumber] of [11,12].entries()){
    const id='light'+i,resistor='limit'+i
    add(id,'led',480+i*118,122)
    add(resistor,'resistor',480+i*118,36)
    wire(pin('arduino','D'+pinNumber),pin(resistor,'1'),3)
    wire(pin(resistor,'2'),pin(id,'A'),4)
    wire(pin(id,'K'),pin('arduino','GND'),1)
  }
  if(project==='temperature'||project==='lcd'||project==='home'){
    add('temperature','tmp36',480,36)
    wire(pin('temperature','VCC'),pin('arduino','5V'))
    wire(pin('temperature','OUT'),pin('arduino','A0'),2)
    wire(pin('temperature','GND'),pin('arduino','GND'),1)
  }
  if(project==='motion'||project==='home'){
    add('pir','pir',480,36)
    wire(pin('pir','VCC'),pin('arduino','5V'))
    wire(pin('pir','OUT'),pin('arduino','D2'),2)
    wire(pin('pir','GND'),pin('arduino','GND'),1)
  }
  if(project==='servo'){
    add('servo','servo',480,225)
    add('servoSupply','supply5',660,225)
    wire(pin('servo','SIG'),pin('arduino','D9'),3)
    wire(pin('servo','VCC'),pin('servoSupply','+'))
    wire(pin('servo','GND'),pin('servoSupply','−'),1)
    wire(pin('servoSupply','−'),pin('arduino','GND'),1)
  }
  if(project==='motor'||project==='obstacle'||project==='line'){
    add('motorSupply','supply6',480,420)
    wire(pin('motorSupply','−'),pin('arduino','GND'),1)
    const channels=project==='motor'?[['motor',5,7,8]]:[['left motor',5,7,8],['right motor',6,9,10]]
    for(const [i,[motor,enable,in1,in2]] of channels.entries()){
      const driver='driver'+i,motorId=String(motor).replace(' ','-'),y=205+i*100
      add(driver,'driver',466,y)
      add(motorId,'motor',770,y)
      wire(pin('motorSupply','+'),pin(driver,'VS'))
      wire(pin(driver,'5V'),pin('arduino','5V'))
      wire(pin(driver,'GND'),pin('arduino','GND'),1)
      wire(pin(driver,'IN1'),pin('arduino','D'+in1),2)
      wire(pin(driver,'IN2'),pin('arduino','D'+in2),3)
      wire(pin(driver,'ENA'),pin('arduino','D'+enable),4)
      wire(pin(driver,'OUT1'),pin(motorId,'1'),2)
      wire(pin(driver,'OUT2'),pin(motorId,'2'),3)
    }
  }
  if(project==='line')for(const [i,boardPin] of [2,3].entries()){
    const sensor='ir'+i
    add(sensor,'ir',480+i*165,36)
    wire(pin(sensor,'VCC'),pin('arduino','5V'))
    wire(pin(sensor,'GND'),pin('arduino','GND'),1)
    wire(pin(sensor,'OUT'),pin('arduino','D'+boardPin),2)
  }
  if(project==='lcd'){
    add('lcd','lcd',480,225)
    for(const [terminal,boardPin] of Object.entries({VCC:'5V',GND:'GND',RW:'GND',RS:'D12',E:'D11',D4:'D4',D5:'D5',D6:'D6',D7:'D7'}))
      wire(pin('lcd',terminal),pin('arduino',boardPin),terminal==='VCC'?0:boardPin==='GND'?1:3)
  }
  if(project==='button'||project==='servo'||project==='motor'){
    add('button','button',480,36)
    wire(pin('button','1'),pin('arduino','D2'),2)
    wire(pin('button','2'),pin('arduino','GND'),1)
  }
  if(project==='analog'){
    add('pot','pot',480,36)
    wire(pin('pot','1'),pin('arduino','GND'),1)
    wire(pin('pot','W'),pin('arduino','A0'),2)
    wire(pin('pot','3'),pin('arduino','5V'))
  }
  if(project==='distance'||project==='obstacle'){
    add('sonar','sonar',480,36)
    wire(pin('sonar','TRIG'),pin('arduino',project==='obstacle'?'D11':'D7'),3)
    wire(pin('sonar','ECHO'),pin('arduino',project==='obstacle'?'D12':'D6'),2)
    wire(pin('sonar','VCC'),pin('arduino','5V'))
    wire(pin('sonar','GND'),pin('arduino','GND'),1)
  }
  return circuit
}
