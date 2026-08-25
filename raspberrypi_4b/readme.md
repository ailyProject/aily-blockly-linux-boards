# Raspberry Pi 4B

Raspberry Pi 4 Model B Linux Python 板卡包，面向 BCM2711，通过 SSH 在 Raspberry Pi OS 上运行 CPython 项目。项目入口为 `main.py`。

这不是 Raspberry Pi Pico；Pico 继续使用 `@aily-project/board-raspberrypi_pico` 和 RP2040 Arduino/UF2 工具链。

## Project and connection contract

| Setting | Value |
| --- | --- |
| Board modes | `["python"]` |
| Connector | `ssh` |
| Temporary-run transport | SSH PTY |
| Output / input | Combined PTY / PTY |
| Stop | Process group with token + start time |
| Remote files | SFTP |
| Autostart | User systemd unit `aily-<project>.service` |
| Unit directory | `~/.config/systemd/user` |
| Entry file | `main.py` |

桌面应用只连接用户提供的 SSH 主机，不扫描局域网。

## Hardware profile

- 40-pin GPIO 使用 BCM 编号；GPIO0/1 保留，普通下拉项提供 GPIO2～27。
- I2C1 使用 GPIO2/3，SPI0 使用 GPIO7～11；使用前需要在 Raspberry Pi OS 中启用接口并配置设备权限。
- BCM2711 只有两个独立硬件 PWM 通道：GPIO12/18 复用 `PWM0_0`，GPIO13/19 复用 `PWM0_1`。
- GPIO14/15 对应 40-pin UART；启用串口硬件、关闭串口控制台后，通过稳定别名 `/dev/serial0` 使用。
- 板载 PWR/ACT 状态灯不是 GPIO17，因此 `builtinLed` 为空。
- CSI 摄像头应优先使用 Picamera2/libcamera；`/dev/video0` 仅作为通用 V4L2 默认设备，实际节点需要在目标系统确认。

## Libraries

模板默认安装以下 0.0.1 功能包：

- 语言基础：`lib-core`、`lib-core-logic`、`lib-core-loop`、`lib-core-math`、`lib-core-text`、`lib-core-variables`、`lib-datetime`
- 通用能力：`lib-file`、`lib-json`、`lib-vision`、`lib-network`、`lib-filesystem`、`lib-camera`、`lib-serial`、`lib-audio`
- 树莓派硬件：`lib-gpio`、`lib-gpiozero-devices`、`lib-rpi-i2c`、`lib-rpi-spi`、`lib-rpi-picamera2`

I²C、SPI、CSI 相机和 GPIO 仍需在 Raspberry Pi OS 中启用相应接口并配置设备权限。Build HAT、Sense HAT、IMX500、Hailo 和 AI 框架属于外设/版本敏感能力，不作为每个新项目的默认依赖，可按需添加。

## Sources

- [Raspberry Pi 4 Model B](https://www.raspberrypi.com/products/raspberry-pi-4-model-b/)
- [GPIO and 40-pin header](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#gpio-and-the-40-pin-header)
- [UART configuration](https://www.raspberrypi.com/documentation/computers/configuration.html#configure-uarts)
- [BCM2711 peripherals](https://datasheets.raspberrypi.com/bcm2711/bcm2711-peripherals.pdf)

`board.webp` 暂用通用 Raspberry Pi 品牌占位图；正式发布目录前应替换为有明确使用许可的 4B 图片。
