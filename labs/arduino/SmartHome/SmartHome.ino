// PIR OUT to D2. TMP36 OUT to A0. Alarm indicator D13.
void setup() {
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  bool motion = digitalRead(2) == HIGH;
  float temperature = (analogRead(A0) * 5.0 / 1024.0 - 0.5) * 100;
  digitalWrite(13, motion || temperature >= 30 ? HIGH : LOW);
  Serial.print(motion ? "Occupied, " : "Clear, ");
  Serial.print(temperature, 1);
  Serial.println(" C");
  delay(80);
}
