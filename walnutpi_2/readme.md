# WalnutPi 2B

本包对应 Allwinner T527（8 核 Cortex-A55，最高 1.8 GHz）的 WalnutPi 2B，使用 Debian CPython，并通过 `linux-ssh` 运行时执行 `main.py`。目录名和 npm 包名分别为 `walnutpi_2`、`@aily-project/board-walnutpi_2`；底层兼容类型保留为 `allwinner:t527:walnutpi_2b`，供配套积木库识别。

## 运行时约定

| 配置 | 值 |
| --- | --- |
| 开发模式 | Python |
| 运行时适配器 | `linux-ssh` |
| 临时运行 | SSH PTY + SFTP |
| 入口文件 | `main.py` |
| 开机自启动 | `/boot/start/aily-<project>.sh` |

开机脚本必须以后台方式运行程序，否则会阻塞系统启动流程。桌面端只连接用户指定的 SSH 主机，不主动扫描局域网。

## 引脚编号与接口

`board.json` 中 GPIO、PWM 和总线引脚的机器值统一采用 WalnutPi 官方 `gpioc` 的 **Physical（40-pin 物理针脚）编号**。板载按键与 LED 不在 40-pin 排针上，官方虚拟编号分别为 KEY `41`（PB7，低电平按下）和 LED `42`（PB8，高电平点亮）。

- GPIO：28 个可编程 40-pin 信号脚，另加 KEY 41 和 LED 42。
- UART：`/dev/ttyS2` 至 `/dev/ttyS8`；UART0 是独立的 3-pin 调试串口，不列入 40-pin GPIO 选择器。
- I²C：I2C1 为 SDA Pin 3 / SCL Pin 5，I2C2 为 SDA Pin 27 / SCL Pin 28。
- SPI：使用 SPI1；SCLK Pin 23、MOSI Pin 19、MISO Pin 21、CS0 Pin 24、CS1 Pin 26，对应 `/dev/spidev1.0` 和 `/dev/spidev1.1`。
- PWM：按官方 `gpio pin pwm` 列表提供 22 个物理针脚。Pin 5 与 Pin 22 都显示为 PWM8，并复用同一底层 PWM0-8 硬件通道，不能作为两个独立 PWM 同时控制。

UART、I²C 和 SPI 复用功能需要先按官方文档使用 `set-device enable ...` 启用并重启。PWM 无需单独启用，但使用前应关闭占用同一针脚的其他复用功能并重启；同一针脚的多种复用功能不能同时使用。

## 能力说明

- 摄像头：硬件支持 MIPI CSI OV5647 和 USB UVC。MIPI 示例要求 WalnutPi 2B 系统镜像不低于 1.6.0，并使用 NV12 数据和 `walnutpi.isp`；MIPI 必须占用 `/dev/video0`，USB 摄像头节点会随连接与启动顺序变化。当前通用 `@aily-project/lib-camera` 只生成普通 `cv2.VideoCapture`，因此 USB UVC 可直接使用，OV5647 仍需用户补充 ISP 初始化代码。
- 音频：支持 HDMI 和经 FPC 转接的 HPOUT/3.5 mm 输出；录音能力来自 USB 麦克风，板上没有内置麦克风。
- 显示/触摸能力标记为 `false`，表示本板卡包没有板载显示或触摸积木接口；硬件本身仍提供 HDMI 与 MIPI DSI 输出。
- 板载没有 IMU，因此 `imu` 为 `false`；Wi-Fi 6、Bluetooth 5、千兆以太网及 GPIO/PWM/UART/I²C/SPI 均受硬件支持。

## 模板依赖

新项目使用当前拆分库：`@aily-project/lib-core`、`lib-vision`、`lib-network`、`lib-filesystem`、`lib-camera`、`lib-gpio`、`lib-serial` 和 `lib-audio`，版本均为 `0.0.1`。

注意：板卡元数据的物理针脚编号已经按 WalnutPi 官方接口校正，但当前通用 `@aily-project/lib-gpio` 生成器使用 `gpiozero` 数字针脚接口；它与 WalnutPi Physical 编号的实际兼容性尚未得到验证。官方 Python 示例使用 Blinka（`board`、`digitalio`、`pwmio`），C 示例使用 `gpioc`。在配套库完成适配前，不应把元数据校正等同于 GPIO 积木已通过实机验证。

## 官方资料

- [WalnutPi 2 文档](https://wiki.walnutpi.com/docs/walnutpi_2/)
- [硬件参数](https://wiki.walnutpi.com/docs/walnutpi_2/intro/hw-parameter/)
- [GPIO 与 40-pin 定义](https://wiki.walnutpi.com/docs/walnutpi_2/gpio/gpio_intro/)
- [PWM](https://wiki.walnutpi.com/docs/walnutpi_2/gpio/pwm/)、[UART](https://wiki.walnutpi.com/docs/walnutpi_2/c/uart/)、[I²C](https://wiki.walnutpi.com/docs/walnutpi_2/c/i2c/)、[SPI](https://wiki.walnutpi.com/docs/walnutpi_2/c/spi/)
- [官方 Blinka WalnutPi 2B 引脚映射](https://github.com/walnutpi/Adafruit_Blinka/blob/main/src/adafruit_blinka/board/walnutpi/walnutpi2b.py)、[官方 gpioc WalnutPi 2B 板级映射](https://github.com/walnutpi/gpioc/blob/c59af9c621379a956147ab29a15c10ce01c1cd33/libgpio/board-walnutpi2b.c)
- [MIPI 摄像头](https://wiki.walnutpi.com/docs/walnutpi_2/os_software/mipi_cam/)、[USB 摄像头](https://wiki.walnutpi.com/docs/walnutpi_2/os_software/usb_cam/)、[音频](https://wiki.walnutpi.com/docs/walnutpi_2/os_software/audio/)
- [开机自启动](https://wiki.walnutpi.com/docs/walnutpi_2/os_software/auto_run/)

`board.webp` 沿用原目录中的现有图片；其授权说明文件当前缺失，发布前需要重新确认图片来源和许可。
