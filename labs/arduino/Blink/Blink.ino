// RoboLearn Studio Uno practical. D2 button to GND with the internal pull-up.
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  pinMode(2, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  bool pressed = digitalRead(2) == LOW;
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println(pressed ? "D2 pressed" : "LED high");
  delay(pressed ? 125 : 500);
  digitalWrite(LED_BUILTIN, LOW);
  delay(pressed ? 125 : 500);
}
