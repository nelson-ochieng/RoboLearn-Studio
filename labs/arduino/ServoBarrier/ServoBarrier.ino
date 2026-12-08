// Switch to D2 and GND. Use a 5 V servo supply with common ground.
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  bool open = digitalRead(2) == LOW;
  digitalWrite(9, HIGH);
  if (open) delayMicroseconds(2000);
  else delayMicroseconds(1000);
  digitalWrite(9, LOW);
  Serial.println(open ? "Barrier open" : "Barrier closed");
  delay(18);
}
