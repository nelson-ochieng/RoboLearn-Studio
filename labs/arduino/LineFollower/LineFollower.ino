// IR inputs D2 and D3, active HIGH on a reflective line.
// Left ENA D5, IN1 D7, IN2 D8. Right ENA D6, IN1 D9, IN2 D10.
void setup() {
  for (byte pin = 7; pin <= 10; pin++) pinMode(pin, OUTPUT);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  digitalWrite(7, HIGH);
  digitalWrite(9, HIGH);
  Serial.begin(9600);
}
void loop() {
  bool left = digitalRead(2);
  bool right = digitalRead(3);
  analogWrite(5, right ? 160 : left ? 64 : 0);
  analogWrite(6, left ? 160 : right ? 64 : 0);
  Serial.println(left && right ? "Forward" : left ? "Steer left" : right ? "Steer right" : "Line lost: stop");
  delay(50);
}
