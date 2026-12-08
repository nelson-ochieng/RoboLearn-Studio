import {useEffect,useMemo,useState} from 'react'
import {download} from './api'
import {CheckCircle2,Circle,Play,Pause,RotateCcw,Download,AlertTriangle,ArrowRight,PlugZap} from 'lucide-react'

type Wire = {
  id:string;group:string;label:string;from:string;to:string;options:string[]
  x1:number;y1:number;x2:number;y2:number;hint:string
}
const wires:Wire[]=[
  {id:'left-a',group:'Motors',label:'Left motor terminal A',from:'Left DC motor · terminal A',to:'L298N OUT1',options:['L298N OUT1','L298N OUT2','L298N OUT3','L298N OUT4'],x1:150,y1:116,x2:475,y2:118,hint:'Connect one motor lead to OUT1.'},
  {id:'left-b',group:'Motors',label:'Left motor terminal B',from:'Left DC motor · terminal B',to:'L298N OUT2',options:['L298N OUT1','L298N OUT2','L298N OUT3','L298N OUT4'],x1:150,y1:150,x2:475,y2:148,hint:'Connect the other motor lead to OUT2.'},
  {id:'right-a',group:'Motors',label:'Right motor terminal A',from:'Right DC motor · terminal A',to:'L298N OUT3',options:['L298N OUT1','L298N OUT2','L298N OUT3','L298N OUT4'],x1:150,y1:255,x2:475,y2:178,hint:'Connect one motor lead to OUT3.'},
  {id:'right-b',group:'Motors',label:'Right motor terminal B',from:'Right DC motor · terminal B',to:'L298N OUT4',options:['L298N OUT1','L298N OUT2','L298N OUT3','L298N OUT4'],x1:150,y1:289,x2:475,y2:208,hint:'Connect the other motor lead to OUT4.'},
  {id:'battery-plus',group:'Power and ground',label:'Motor battery positive',from:'Battery + (6–9V)',to:'L298N +12V / VS',options:['L298N +12V / VS','L298N GND','L298N 5V'],x1:150,y1:350,x2:475,y2:244,hint:'Use a suitable motor supply. Do not connect the motor battery to Arduino 5V.'},
  {id:'battery-ground',group:'Power and ground',label:'Motor battery negative',from:'Battery −',to:'L298N GND',options:['L298N GND','L298N +12V / VS','L298N 5V'],x1:150,y1:378,x2:475,y2:274,hint:'The battery negative must reach the motor driver ground.'},
  {id:'common-ground',group:'Power and ground',label:'Common ground',from:'Arduino GND',to:'L298N GND',options:['L298N GND','L298N +12V / VS','L298N 5V'],x1:280,y1:350,x2:475,y2:274,hint:'Arduino and motor driver must share a common ground.'},
  {id:'ena',group:'Arduino control',label:'Left motor enable (PWM)',from:'Arduino D5 (PWM)',to:'L298N ENA',options:['L298N ENA','L298N IN1','L298N IN2','L298N ENB'],x1:280,y1:80,x2:475,y2:300,hint:'Remove the ENA jumper if you want Arduino PWM speed control.'},
  {id:'in1',group:'Arduino control',label:'Left motor direction 1',from:'Arduino D8',to:'L298N IN1',options:['L298N IN1','L298N IN2','L298N IN3','L298N IN4'],x1:280,y1:105,x2:475,y2:326,hint:'D8 controls the first direction input for the left motor.'},
  {id:'in2',group:'Arduino control',label:'Left motor direction 2',from:'Arduino D9',to:'L298N IN2',options:['L298N IN1','L298N IN2','L298N IN3','L298N IN4'],x1:280,y1:130,x2:475,y2:350,hint:'D9 controls the second direction input for the left motor.'},
  {id:'in3',group:'Arduino control',label:'Right motor direction 1',from:'Arduino D10',to:'L298N IN3',options:['L298N IN1','L298N IN2','L298N IN3','L298N IN4'],x1:280,y1:155,x2:475,y2:374,hint:'D10 controls the first direction input for the right motor.'},
  {id:'in4',group:'Arduino control',label:'Right motor direction 2',from:'Arduino D11',to:'L298N IN4',options:['L298N IN1','L298N IN2','L298N IN3','L298N IN4'],x1:280,y1:180,x2:475,y2:398,hint:'D11 controls the second direction input for the right motor.'},
  {id:'enb',group:'Arduino control',label:'Right motor enable (PWM)',from:'Arduino D6 (PWM)',to:'L298N ENB',options:['L298N ENA','L298N ENB','L298N IN3','L298N IN4'],x1:280,y1:205,x2:475,y2:420,hint:'Remove the ENB jumper if you want Arduino PWM speed control.'},
  {id:'trig',group:'Ultrasonic sensor',label:'Ultrasonic trigger',from:'Arduino D7',to:'HC-SR04 TRIG',options:['HC-SR04 TRIG','HC-SR04 ECHO','HC-SR04 VCC','HC-SR04 GND'],x1:280,y1:240,x2:650,y2:130,hint:'The Arduino sends a short trigger pulse from D7.'},
  {id:'echo',group:'Ultrasonic sensor',label:'Ultrasonic echo',from:'Arduino D4',to:'HC-SR04 ECHO',options:['HC-SR04 TRIG','HC-SR04 ECHO','HC-SR04 VCC','HC-SR04 GND'],x1:280,y1:265,x2:650,y2:160,hint:'The sensor returns an echo pulse to D4.'},
  {id:'sensor-vcc',group:'Ultrasonic sensor',label:'Sensor power',from:'Arduino 5V',to:'HC-SR04 VCC',options:['HC-SR04 VCC','HC-SR04 GND','HC-SR04 TRIG','HC-SR04 ECHO'],x1:280,y1:290,x2:650,y2:190,hint:'Power the HC-SR04 from the Arduino 5V pin.'},
  {id:'sensor-gnd',group:'Ultrasonic sensor',label:'Sensor ground',from:'Arduino GND',to:'HC-SR04 GND',options:['HC-SR04 VCC','HC-SR04 GND','HC-SR04 TRIG','HC-SR04 ECHO'],x1:280,y1:315,x2:650,y2:220,hint:'Connect sensor ground to the shared ground.'},
]

const starterSketch=`// RoboLearn Studio — Arduino obstacle-avoiding car
// Board: Arduino Uno + L298N + HC-SR04

const int ENA = 5;  // left motor speed (PWM)
const int IN1 = 8;
const int IN2 = 9;
const int ENB = 6;  // right motor speed (PWM)
const int IN3 = 10;
const int IN4 = 11;
const int TRIG = 7;
const int ECHO = 4;

long readDistanceCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long duration = pulseIn(ECHO, HIGH, 25000);
  if (duration == 0) return 400;
  return duration * 0.0343 / 2;
}

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void forward(int speedValue) {
  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);
  digitalWrite(IN3, HIGH); digitalWrite(IN4, LOW);
  analogWrite(ENA, speedValue);
  analogWrite(ENB, speedValue);
}

void stopMotors() {
  analogWrite(ENA, 0);
  analogWrite(ENB, 0);
}

void loop() {
  long distance = readDistanceCm();
  Serial.println(distance);

  if (distance < 20) {
    stopMotors();
  } else {
    forward(170);
  }
  delay(60);
}`

const groups=['Motors','Power and ground','Arduino control','Ultrasonic sensor']
const codeChecks=[
  ['ENA and ENB PWM','analogWrite(ENA','analogWrite(ENB'],
  ['Motor direction outputs','digitalWrite(IN1','digitalWrite(IN2','digitalWrite(IN3','digitalWrite(IN4'],
  ['Ultrasonic measurement','pulseIn(ECHO'],
  ['Obstacle response','if (distance < 20','stopMotors()'],
]

export function RoboticsWorkshop() {
  const [connections,setConnections]=useState<Record<string,string>>({})
  const [attached,setAttached]=useState<Record<string,boolean>>({})
  const [sketch,setSketch]=useState(starterSketch)
  const [checked,setChecked]=useState(false)
  const [distance,setDistance]=useState(55)
  const [running,setRunning]=useState(false)
  const [position,setPosition]=useState(12)
  const [ticks,setTicks]=useState(0)
  const [serial,setSerial]=useState('Simulation ready. Complete the wiring and check the sketch.')
  const correct=wires.filter(w=>attached[w.id]&&connections[w.id]===w.to).length
  const wrong=wires.filter(w=>attached[w.id]&&connections[w.id]!==w.to).length
  const wiringReady=correct===wires.length
  const missing=useMemo(()=>codeChecks.filter(check=>check.slice(1).some(token=>!sketch.includes(token))).map(check=>check[0]),[sketch])
  const codeReady=missing.length===0
  const ready=wiringReady&&codeReady

  useEffect(()=>{
    if(!running)return
    const timer=window.setInterval(()=>{
      setTicks(value=>value+1)
      if(distance<20){
        setRunning(false)
        setSerial('HC-SR04: '+distance+' cm. Obstacle detected — stopMotors() executed in the learning model.')
      } else {
        setPosition(value=>value>=88?12:value+2)
        setSerial('HC-SR04: '+distance+' cm. Both motor channels commanded forward at PWM 170.')
      }
    },180)
    return ()=>window.clearInterval(timer)
  },[running,distance])

  function attach(id:string) {
    setAttached(value=>({...value,[id]:true}))
    setChecked(false)
  }
  function reset() {
    setConnections({});setAttached({});setRunning(false);setPosition(12);setTicks(0);setChecked(false)
    setSerial('Workbench reset. Start with the motor outputs.')
  }
  function checkSketch() {
    setChecked(true)
    setSerial(codeReady?'Sketch structure check passed. This checks the guided code pattern; it is not a compiler.':'Sketch needs attention: '+missing.join(', '))
  }
  function run() {
    setChecked(true)
    if(!ready){setSerial('Cannot run yet. Correct every wire and pass the sketch checks.');return}
    setPosition(12);setRunning(true)
    setSerial('Virtual robot started. The browser learning model is driving the differential chassis.')
  }

  return <div className="rw-workshop">
    <div className="rw-heading">
      <div><p className="eyebrow">ROBOTICS WORKSHOP · GUIDED PRACTICAL 001</p><h1>Build an obstacle-avoiding robot</h1>
        <p>Assemble the drivetrain, wire the motor driver and distance sensor, write the Arduino sketch, then test the robot.</p></div>
      <div className="rw-progress"><strong>{Math.round(correct/wires.length*100)}%</strong><span>Wiring complete</span><div><i style={{width:(correct/wires.length*100)+'%'}}/></div></div>
    </div>

    <div className="rw-stats">
      <span><b>{correct}</b> / {wires.length} correct connections</span><span><b>{wrong}</b> incorrect</span><span><b>{codeReady?'Ready':'Code incomplete'}</b> sketch status</span>
    </div>

    <div className="rw-grid">
      <section className="card rw-workbench">
        <div className="rw-section-title"><div><span className="tag">01 · VIRTUAL ASSEMBLY</span><h2>Connect the robot</h2></div><button onClick={reset}><RotateCcw size={15}/>Reset bench</button></div>
        <p className="muted">Choose the destination for each wire, then attach it. Incorrect connections are highlighted so you can diagnose them.</p>
        <div className="rw-diagram">
          <svg viewBox="0 0 760 460" role="img" aria-label="Wiring overview of Arduino, L298N motor driver, two motors and ultrasonic sensor">
            {wires.filter(w=>attached[w.id]).map(w=><line key={w.id} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke={connections[w.id]===w.to?'#34d399':'#fb7185'} strokeWidth="3" strokeLinecap="round" opacity=".85"/>)}
            <rect x="24" y="28" width="160" height="340" rx="14" fill="#163d42" stroke="#38bdf8" strokeWidth="2"/>
            <text x="104" y="55" textAnchor="middle" fill="#e0f2fe" fontSize="15" fontWeight="700">MOTORS</text>
            <rect x="42" y="78" width="124" height="106" rx="10" fill="#263746" stroke="#94a3b8"/>
            <text x="104" y="100" textAnchor="middle" fill="#fff" fontSize="12">LEFT MOTOR</text><circle cx="104" cy="132" r="21" fill="#0f172a" stroke="#64748b" strokeWidth="5"/><text x="104" y="137" textAnchor="middle" fill="#fff" fontSize="11">M1</text>
            <rect x="42" y="218" width="124" height="106" rx="10" fill="#263746" stroke="#94a3b8"/>
            <text x="104" y="240" textAnchor="middle" fill="#fff" fontSize="12">RIGHT MOTOR</text><circle cx="104" cy="272" r="21" fill="#0f172a" stroke="#64748b" strokeWidth="5"/><text x="104" y="277" textAnchor="middle" fill="#fff" fontSize="11">M2</text>
            <rect x="218" y="28" width="130" height="340" rx="14" fill="#17417b" stroke="#60a5fa" strokeWidth="2"/>
            <text x="283" y="55" textAnchor="middle" fill="#eff6ff" fontSize="15" fontWeight="700">ARDUINO</text>
            {['D5 PWM','D8','D9','D10','D11','D6 PWM','D7','D4','5V','GND'].map((pin,i)=><g key={pin}><circle cx="280" cy={80+i*27} r="5" fill="#fbbf24"/><text x="295" y={84+i*27} fill="#e0f2fe" fontSize="11">{pin}</text></g>)}
            <rect x="415" y="28" width="155" height="340" rx="14" fill="#334155" stroke="#94a3b8" strokeWidth="2"/>
            <text x="492" y="55" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">L298N DRIVER</text>
            {['OUT1','OUT2','OUT3','OUT4','+12V','GND','ENA','IN1','IN2','IN3','IN4','ENB'].map((pin,i)=><g key={pin}><circle cx="435" cy={82+i*23} r="5" fill="#fbbf24"/><text x="450" y={86+i*23} fill="#fff" fontSize="11">{pin}</text></g>)}
            <rect x="606" y="72" width="132" height="184" rx="14" fill="#164e63" stroke="#67e8f9" strokeWidth="2"/>
            <text x="672" y="98" textAnchor="middle" fill="#ecfeff" fontSize="13" fontWeight="700">HC-SR04</text>
            {['TRIG','ECHO','VCC','GND'].map((pin,i)=><g key={pin}><circle cx="626" cy={128+i*29} r="5" fill="#fbbf24"/><text x="641" y={132+i*29} fill="#ecfeff" fontSize="11">{pin}</text></g>)}
            <text x="30" y="420" fill="#a5b4fc" fontSize="11">GREEN = correct · RED = incorrect</text>
            <text x="30" y="440" fill="#94a3b8" fontSize="10">Diagram is a guided wiring map, not a scale PCB layout.</text>
          </svg>
        </div>
        {groups.map(group=><div className="rw-wire-group" key={group}><h3>{group}</h3>{wires.filter(w=>w.group===group).map(w=>{
          const isAttached=!!attached[w.id],isCorrect=isAttached&&connections[w.id]===w.to
          return <div className={'rw-wire '+(isCorrect?'is-correct':isAttached?'is-wrong':'')} key={w.id}>
            <div className="rw-wire-copy"><strong>{w.label}</strong><small>{w.from} <ArrowRight size={12}/> {isAttached?connections[w.id]:'choose destination'}</small><small>{w.hint}</small></div>
            <select aria-label={'Destination for '+w.label} value={connections[w.id]||''} onChange={e=>{setConnections(v=>({...v,[w.id]:e.target.value}));setAttached(v=>({...v,[w.id]:false}));setChecked(false)}}><option value="">Select pin…</option>{w.options.map(option=><option key={option}>{option}</option>)}</select>
            <button disabled={!connections[w.id]} onClick={()=>attach(w.id)}>{isCorrect?<CheckCircle2 size={15}/>:<PlugZap size={15}/>} {isCorrect?'Connected':'Attach'}</button>
          </div>
        })}</div>)}
      </section>

      <div className="rw-side">
        <section className="card">
          <span className="tag">02 · PROGRAM THE ROBOT</span><h2>Arduino sketch</h2>
          <p className="muted">Edit the sketch. Check that it configures both motor channels, reads the ultrasonic sensor and stops for an obstacle.</p>
          <textarea className="rw-code" spellCheck={false} aria-label="Arduino robot sketch" value={sketch} onChange={e=>{setSketch(e.target.value);setChecked(false);setRunning(false)}}/>
          <div className="row"><button onClick={checkSketch}>Check sketch</button><button onClick={()=>download('RoboLearn-Obstacle-Avoider.ino',sketch,'text/plain')}><Download size={15}/>Download .ino</button></div>
          {checked&&<div className="rw-checks">{codeChecks.map(check=><p key={check[0]} className={check.slice(1).every(token=>sketch.includes(token))?'good':'bad'}>{check.slice(1).every(token=>sketch.includes(token))?'✓':'•'} {check[0]}</p>)}</div>}
          <p className="rw-note"><AlertTriangle size={14}/> The sketch checker validates required code patterns. Compile the downloaded sketch with Arduino CLI or Arduino IDE before flashing a physical board.</p>
        </section>
        <section className="card">
          <span className="tag">03 · TEST THE ROBOT</span><h2>Virtual robot simulator</h2>
          <p className="muted">The learning model demonstrates differential-drive movement and obstacle response. It does not execute the downloaded firmware.</p>
          <label className="rw-distance">Obstacle distance: <b>{distance} cm</b><input type="range" min="5" max="100" value={distance} onChange={e=>{setDistance(Number(e.target.value));setRunning(false)}}/></label>
          <div className="rw-track">
            <div className="rw-obstacle" style={{right:(100-distance)+'%'}}/>
            <div className="rw-car" style={{left:position+'%'}}><span/><i/><b>ROBOT</b></div>
            <div className="rw-track-label">TEST TRACK · FRONT SENSOR</div>
          </div>
          <div className="row"><button className="primary" disabled={!ready||running} onClick={run}><Play size={15}/>Run simulation</button><button disabled={!running} onClick={()=>setRunning(false)}><Pause size={15}/>Pause</button><button onClick={()=>{setRunning(false);setPosition(12);setTicks(0);setSerial('Simulation reset.')}}><RotateCcw size={15}/>Reset</button></div>
          <div className="rw-console" role="status"><span>SIMULATOR OUTPUT</span>{serial}<small>Simulation cycles: {ticks}</small></div>
          {!wiringReady&&<p className="rw-warning">Connect all {wires.length} wires correctly to unlock the simulation ({correct}/{wires.length}).</p>}
          {wiringReady&&!codeReady&&<p className="rw-warning">Fix these sketch checks: {missing.join(', ')}.</p>}
        </section>
      </div>
    </div>
    <section className="card rw-safety"><h2>Before connecting real hardware</h2><ul>
      <li>Disconnect power before changing motor or driver wiring.</li>
      <li>Use a separate suitable motor battery; never power DC motors from an Arduino I/O pin.</li>
      <li>Connect Arduino GND, driver GND and battery negative together.</li>
      <li>Check the exact L298N module's 5V regulator and ENA/ENB jumper arrangement before powering it.</li>
      <li>Keep wheels raised during the first physical motor test and secure the robot chassis.</li>
    </ul></section>
  </div>
}
