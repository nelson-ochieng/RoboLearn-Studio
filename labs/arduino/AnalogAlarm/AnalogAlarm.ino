// Wire a potentiometer's wiper to A0 and its ends to 5V and GND.
const byte sensorPin = A0;
const byte ledPin = 13;
const int threshold = 512;

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(sensorPin);
  digitalWrite(ledPin, reading >= threshold ? HIGH : LOW);
  Serial.println(reading);
  delay(50);
}
