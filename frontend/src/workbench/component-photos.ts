import type {Kind} from './model'
import uno from './photos/uno.webp'
import nano from './photos/nano.webp'
import breadboard from './photos/breadboard.webp'
import sonar from './photos/sonar.webp'
import servo from './photos/servo.webp'
import led from './photos/led.webp'
import pot from './photos/pot.webp'

type Photo = {src:string;description:string;author:string;file:string;license:string}
const breadboardPhoto:Photo={src:breadboard,description:'White solderless breadboard',author:'Evan-Amos',file:'Electronics-White-Breadboard.jpg',license:'Public domain'}

export const componentPhotos:Partial<Record<Kind,Photo>>={
  uno:{src:uno,description:'Arduino Uno R3 SMD board',author:'Clic17',file:'ArduinoUnoSMD.jpg',license:'CC BY-SA 4.0'},
  nano:{src:nano,description:'Classic Arduino Nano board',author:'MakeMagazinDE',file:'Arduino_nano.jpg',license:'CC BY-SA 4.0'},
  half:breadboardPhoto,full:breadboardPhoto,
  sonar:{src:sonar,description:'HC-SR04 ultrasonic module',author:'Suyash Dwivedi',file:'HC-SR04_ultrasonic_distance_sensor_module_pcb.jpg',license:'CC BY-SA 4.0'},
  servo:{src:servo,description:'SG90-style micro servo',author:'Suyash Dwivedi',file:'Tower_Pro_SG90_micro_servo_motor.jpg',license:'CC BY-SA 4.0'},
  led:{src:led,description:'Red through-hole LED',author:'Ashkananisi7',file:'Red_LED..jpg',license:'CC BY-SA 4.0'},
  pot:{src:pot,description:'Rotary potentiometer',author:'CyberXRef',file:'Potentiometer_(2).JPG',license:'CC BY-SA 3.0'},
}
