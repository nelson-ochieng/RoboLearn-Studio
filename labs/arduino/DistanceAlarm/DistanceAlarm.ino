// HC-SR04: TRIG to D7, ECHO to D6, VCC to 5V and GND to GND.
const byte triggerPin = 7;
const byte echoPin = 6;
const byte ledPin = 13;

void setup() {
  pinMode(triggerPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(triggerPin, LOW);
  delayMicroseconds(2);
  digitalWrite(triggerPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(triggerPin, LOW);
  unsigned long duration = pulseIn(echoPin, HIGH, 30000);
  if (duration == 0) {
    digitalWrite(ledPin, LOW);
    Serial.println("No echo");
  } else {
    float distance = duration * 0.0343 / 2.0;
    digitalWrite(ledPin, distance < 20.0 ? HIGH : LOW);
    Serial.print(distance, 1);
    Serial.println(" cm");
  }
  delay(60);
}
