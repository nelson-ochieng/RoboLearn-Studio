// HD44780 in 4-bit mode. R/W to ground. RS=D12 and E=D11.
const byte dataPins[] = {4, 5, 6, 7};
void nibble(byte value) {
  for (byte i = 0; i < 4; i++) digitalWrite(dataPins[i], bitRead(value, i));
  digitalWrite(11, HIGH);
  delayMicroseconds(1);
  digitalWrite(11, LOW);
  delayMicroseconds(50);
}
void send(byte value, bool data) {
  digitalWrite(12, data);
  nibble(value >> 4);
  nibble(value);
}
void setup() {
  pinMode(11, OUTPUT);
  pinMode(12, OUTPUT);
  for (byte pin : dataPins) pinMode(pin, OUTPUT);
  delay(20);
  nibble(3); delay(5);
  nibble(3); delay(1);
  nibble(3); nibble(2);
  send(0x28, false);
  send(0x0C, false);
  send(0x01, false);
  delay(2);
}
void loop() {
  const int temp = (analogRead(A0) * 5.0 / 1024.0 - 0.5) * 100;
  char message[17];
  snprintf(message, sizeof(message), "Temp: %4d C", temp);
  send(0x80, false);
  for (const char *letter = message; *letter; letter++) send(*letter, true);
  delay(100);
}
