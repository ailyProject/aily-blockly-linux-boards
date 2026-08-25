# Raspberry Pi 5B

Raspberry Pi 5B（官方产品名 Raspberry Pi 5）Linux Python 板卡包，面向 BCM2712 + RP1，通过 SSH 在 Raspberry Pi OS 上运行 CPython 项目。项目入口为 `main.py`。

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
- RP1 硬件 PWM 默认列出 GPIO12/13/18/19，对应 `PWM0_CH0`～`PWM0_CH3`。GPIO14/15 也是 CH2/CH3 的替代引脚，但本配置将它们留给 UART0。
- Pi 5 默认 `/dev/serial0` 指向专用 Debug UART，而不是 40-pin。要在 GPIO14/15 使用 UART0，请在 `/boot/firmware/config.txt` 启用 `dtoverlay=uart0-pi5`，关闭占用该端口的串口控制台，并在重启后使用 `/dev/ttyAMA0`。
- 板载状态灯不是 GPIO17，因此 `builtinLed` 为空。
- CSI 摄像头应优先使用 Picamera2/libcamera；`/dev/video0` 仅作为通用 V4L2 默认设备，实际节点需要在目标系统确认。

## Libraries

模板默认安装以下 0.0.1 功能包：

- 语言基础：`lib-core`、`lib-core-logic`、`lib-core-loop`、`lib-core-math`、`lib-core-text`、`lib-core-variables`、`lib-datetime`
- 通用能力：`lib-file`、`lib-json`、`lib-vision`、`lib-network`、`lib-filesystem`、`lib-camera`、`lib-serial`、`lib-audio`
- 树莓派硬件：`lib-gpio`、`lib-gpiozero-devices`、`lib-rpi-i2c`、`lib-rpi-spi`、`lib-rpi-picamera2`

I²C、SPI、CSI 相机和 GPIO 仍需在 Raspberry Pi OS 中启用相应接口并配置设备权限。Build HAT、Sense HAT、IMX500、Hailo 和 AI 框架属于外设/版本敏感能力，不作为每个新项目的默认依赖，可按需添加。

## Sources

- [Raspberry Pi 5](https://www.raspberrypi.com/products/raspberry-pi-5/)
- [GPIO and 40-pin header](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#gpio-and-the-40-pin-header)
- [UART configuration](https://www.raspberrypi.com/documentation/computers/configuration.html#configure-uarts)
- [RP1 peripherals](https://datasheets.raspberrypi.com/rp1/rp1-peripherals.pdf)
