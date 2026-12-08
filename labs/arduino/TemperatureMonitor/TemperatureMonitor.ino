// TMP36: VCC to 5V, OUT to A0 and GND to ground.
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  float celsius = (analogRead(A0) * 5.0 / 1024.0 - 0.5) * 100;
  digitalWrite(13, celsius >= 30 ? HIGH : LOW);
  Serial.print(celsius, 1);
  Serial.println(" C");
  delay(50);
}
