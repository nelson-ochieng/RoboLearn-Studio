// Connect LEDs through individual resistors on D11 (red), D12 and D13.
const byte lamps[] = {11, 12, 13};
void setup() {
  for (byte pin : lamps) pinMode(pin, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  for (byte pin : lamps) {
    digitalWrite(pin, HIGH);
    Serial.println(pin);
    delay(300);
    digitalWrite(pin, LOW);
  }
}
