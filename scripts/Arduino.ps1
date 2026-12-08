param([ValidateSet('Compile','Upload','Monitor')][string]$Action='Compile',
      [ValidateSet('arduino:avr:uno','arduino:avr:mega','arduino:avr:nano','esp32:esp32:esp32','rp2040:rp2040:rpipico')][string]$Board='arduino:avr:uno',
      [string]$Port,
      [ValidateSet('Blink','ButtonLamp','AnalogAlarm','DistanceAlarm','TrafficLights','TemperatureMonitor','MotionAlarm','ServoBarrier','MotorDrive','LcdTemperature','ObstacleRobot','LineFollower','SmartHome')][string]$Project='Blink')
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not (Get-Command arduino-cli -ErrorAction SilentlyContinue)) { throw 'Install Arduino CLI and add it to PATH.' }
if ($Action -ne 'Compile' -and $Port -notmatch '^COM[0-9]+$') { throw 'Select a physical port such as COM3.' }
$sketch = (Resolve-Path (Join-Path 'labs/arduino' $Project)).Path
$out = Join-Path (Get-Location) ('storage/arduino/' + $Board.Replace(':','-'))
if ($Project -ne 'Blink') { $out = Join-Path $out $Project }
switch ($Action) {
  'Compile' { arduino-cli compile --fqbn $Board --output-dir $out $sketch }
  'Upload' { arduino-cli upload --fqbn $Board --port $Port --input-dir $out $sketch }
  'Monitor' { arduino-cli monitor --fqbn $Board --port $Port --config baudrate=9600 }
}
if ($LASTEXITCODE -ne 0) { throw "Arduino CLI $Action failed." }
