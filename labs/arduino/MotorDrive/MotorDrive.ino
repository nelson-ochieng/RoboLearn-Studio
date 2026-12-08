// L298N: ENA=D5, IN1=D7, IN2=D8. Remove the ENA jumper for PWM.
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(5, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  bool reverse = digitalRead(2) == LOW;
  digitalWrite(7, reverse ? LOW : HIGH);
  digitalWrite(8, reverse ? HIGH : LOW);
  analogWrite(5, 128);
  Serial.println(reverse ? "Reverse" : "Forward");
  delay(50);
}
