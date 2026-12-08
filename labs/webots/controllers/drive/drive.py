"""Drive an e-puck straight, then turn and record simulator sensor readings."""
import json
from controller import Robot

robot = Robot()
step = int(robot.getBasicTimeStep())
sensors = []
motors = []
for side in ("left", "right"):
    motor = robot.getDevice(side + " wheel motor")
    motor.setPosition(float("inf"))
    motor.setVelocity(2.0)
    sensor = robot.getDevice(side + " wheel sensor")
    sensor.enable(step)
    sensors.append(sensor)
    motors.append(motor)
for index in range(100):
    if robot.step(step) == -1:
        break
    if index == 49:
        motors[0].setVelocity(0.7)
    if index in (49, 99):
        print(json.dumps({
            "engine": "Webots", "elapsed_seconds": robot.getTime(),
            "left_wheel_radians": sensors[0].getValue(), "right_wheel_radians": sensors[1].getValue(),
        }), flush=True)
for motor in motors:
    motor.setVelocity(0.0)
