// Left ENA D5, IN1 D7, IN2 D8. Right ENA D6, IN1 D9, IN2 D10.
// HC-SR04 TRIG D11 and ECHO D12.
void setup() {
  for (byte pin = 7; pin <= 11; pin++) pinMode(pin, OUTPUT);
  pinMode(12, INPUT);
  digitalWrite(7, HIGH);
  digitalWrite(9, HIGH);
  Serial.begin(9600);
}
void loop() {
  digitalWrite(11, HIGH);
  delayMicroseconds(10);
  digitalWrite(11, LOW);
  unsigned long pulse = pulseIn(12, HIGH, 30000);
  bool blocked = pulse > 0 && pulse < 1166;
  analogWrite(5, pulse ? (blocked ? 0 : 128) : 0);
  analogWrite(6, pulse ? 128 : 0);
  Serial.println(!pulse ? "No echo: stop" : blocked ? "Steer left" : "Forward");
  delay(60);
}
