// Connect PIR OUT to D2. Use a common ground.
void setup() {
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  bool motion = digitalRead(2) == HIGH;
  digitalWrite(13, motion ? HIGH : LOW);
  Serial.println(motion ? "Motion detected" : "No motion");
  delay(50);
}
