import traffic from '../../../labs/arduino/TrafficLights/TrafficLights.ino?raw'
import trafficHex from '../firmware/TrafficLights.hex?raw'
import temperature from '../../../labs/arduino/TemperatureMonitor/TemperatureMonitor.ino?raw'
import temperatureHex from '../firmware/TemperatureMonitor.hex?raw'
import motion from '../../../labs/arduino/MotionAlarm/MotionAlarm.ino?raw'
import motionHex from '../firmware/MotionAlarm.hex?raw'
import servo from '../../../labs/arduino/ServoBarrier/ServoBarrier.ino?raw'
import servoHex from '../firmware/ServoBarrier.hex?raw'
import motor from '../../../labs/arduino/MotorDrive/MotorDrive.ino?raw'
import motorHex from '../firmware/MotorDrive.hex?raw'
import lcd from '../../../labs/arduino/LcdTemperature/LcdTemperature.ino?raw'
import lcdHex from '../firmware/LcdTemperature.hex?raw'

import obstacle from '../../../labs/arduino/ObstacleRobot/ObstacleRobot.ino?raw'
import obstacleHex from '../firmware/ObstacleRobot.hex?raw'
import line from '../../../labs/arduino/LineFollower/LineFollower.ino?raw'
import lineHex from '../firmware/LineFollower.hex?raw'
import home from '../../../labs/arduino/SmartHome/SmartHome.ino?raw'
import homeHex from '../firmware/SmartHome.hex?raw'

export const firmware = {
  traffic:{sketch:traffic,hex:trafficHex},temperature:{sketch:temperature,hex:temperatureHex},
  motion:{sketch:motion,hex:motionHex},servo:{sketch:servo,hex:servoHex},
  motor:{sketch:motor,hex:motorHex},lcd:{sketch:lcd,hex:lcdHex},
  obstacle:{sketch:obstacle,hex:obstacleHex},line:{sketch:line,hex:lineHex},home:{sketch:home,hex:homeHex},
}
