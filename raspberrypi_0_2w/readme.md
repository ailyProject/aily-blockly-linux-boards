# Raspberry Pi Zero 2 W

Raspberry Pi Zero 2 W Linux Python 板卡包，面向集成 BCM2710A1 与 512MB LPDDR2 的 RP3A0，通过 SSH 在 Raspberry Pi OS 上运行 CPython 项目。项目入口为 `main.py`。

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

- 40-pin GPIO 使用 BCM 编号；GPIO0/1 保留，普通下拉项提供 GPIO2～27。Zero 2 W 的排针焊盘默认未焊接，使用前需要自行焊接排针；Zero 2 WH 才预装排针。
- I2C1 使用 GPIO2/3，SPI0 使用 GPIO7～11；使用前需要在 Raspberry Pi OS 中启用接口并配置设备权限。
- BCM2710A1 具有两个硬件 PWM 通道：GPIO12/18 复用 PWM0，GPIO13/19 复用 PWM1，并不是四个独立通道。
- GPIO14/15 对应 40-pin UART。由于板载蓝牙默认占用 PL011，`/dev/serial0` 通常指向 mini UART；启用串口硬件、关闭串口控制台后使用该稳定别名。mini UART 对核心时钟敏感，`enable_uart=1` 会固定相关时钟。
- 板载 ACT/STATUS LED 位于内部 GPIO29、低电平点亮，并由 Linux LED 驱动管理；它不在 40-pin 排针上，因此当前 GPIO 选择模型中的 `builtinLed` 保持为空。
- CSI-2 摄像头应优先使用 Picamera2/libcamera；`/dev/video0` 仅作为通用 V4L2 默认设备，实际节点需要在目标系统确认。
- 板卡没有 3.5mm 音频接口；音频功能依赖 HDMI 或外接 USB/I2S 音频设备。

## Libraries

模板默认安装以下 0.0.1 功能包：

- 语言基础：`lib-core`、`lib-core-logic`、`lib-core-loop`、`lib-core-math`、`lib-core-text`、`lib-core-variables`、`lib-datetime`
- 通用能力：`lib-file`、`lib-json`、`lib-vision`、`lib-network`、`lib-filesystem`、`lib-camera`、`lib-serial`、`lib-audio`
- 树莓派硬件：`lib-gpio`、`lib-gpiozero-devices`、`lib-rpi-i2c`、`lib-rpi-spi`、`lib-rpi-picamera2`

I²C、SPI、CSI 相机和 GPIO 仍需在 Raspberry Pi OS 中启用相应接口并配置设备权限。Build HAT、Sense HAT、IMX500、Hailo 和 AI 框架属于外设/版本敏感能力，不作为每个新项目的默认依赖，可按需添加。

## Sources

- [Raspberry Pi Zero 2 W](https://www.raspberrypi.com/products/raspberry-pi-zero-2-w/)
- [Raspberry Pi Zero 2 W product brief](https://datasheets.raspberrypi.com/rpizero2/raspberry-pi-zero-2-w-product-brief.pdf)
- [GPIO and 40-pin header](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#gpio-and-the-40-pin-header)
- [UART configuration](https://www.raspberrypi.com/documentation/computers/configuration.html#configure-uarts)
- [BCM2835 ARM peripherals](https://datasheets.raspberrypi.com/bcm2835/bcm2835-peripherals.pdf)

`board.webp` 暂用通用 Raspberry Pi 品牌占位图；正式发布目录前应替换为有明确使用许可的 Zero 2 W 图片。
