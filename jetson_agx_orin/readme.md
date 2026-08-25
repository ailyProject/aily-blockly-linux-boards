# NVIDIA Jetson AGX Orin

面向 Jetson AGX Orin 32GB/64GB 模组与 NVIDIA P3737-0000 参考载板（官方 Developer Kit）的 Linux Python 板卡包，通过 SSH 在 Jetson Linux 上运行 CPython 项目。项目入口为 `main.py`。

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

- J30 40-pin 下拉值采用 NVIDIA Jetson.GPIO 的 BCM 兼容编号；标签同时标出物理 `Pin` 编号。Pin 3/5、8/10、27/28 是默认 SFIO，不作为普通数字 GPIO 列出。Pin 11 是输出专用，Pin 36 是输入专用；Pin 7 可作为双向 GPIO/时钟。
- J30 所有信号均为 3.3V。多数信号经过电平转换器，驱动能力有限；不要连接 5V 逻辑，也不要直接驱动 LED、继电器或电机。
- J30 硬件 I2C8 使用 Pin 3/5，当前系统通常是 `/dev/i2c-7`；J30 硬件 I2C2 使用 Pin 27/28，通常是 `/dev/i2c-1`。板包机器值使用 Linux 总线号 `I2C7`/`I2C1`，以便 SMBus 打开正确节点。后者与板载电源监控、USB-PD、USB Hub、M.2 和摄像头等共享，不要随意扫描或写入未知地址；设备号仍应在目标系统确认。
- UART1 使用 Pin 8/10；当前 JetPack 6/7 通常枚举为 `/dev/ttyTHS1`，JetPack 5 常见 `/dev/ttyTHS0`，两者都已作为候选项提供。运行时仍需用 `dmesg | grep 3100000.serial` 确认实际设备。
- SPI1 使用 Pin 19/21/23/24/26；PWM8/PWM1/PWM5 分别位于 Pin 13/15/18。SPI、PWM 和复用功能必须先用 Jetson-IO 或设备树配置。
- Pin 29/31 是 CAN0 RX/TX，Pin 37/33 是 CAN1 RX/TX。它们只是 SoC 的 3.3V 逻辑信号，必须外接 CAN 收发器，不能直接连接 CANH/CANL。
- 官方开发套件附带 M.2 Key-E Wi-Fi/蓝牙模块；J511 提供麦克风输入和耳机输出，DisplayPort 也支持音频。系统电源灯不是用户 GPIO，因此 `builtinLed` 为空。

## Camera

模板中的通用摄像头积木按 USB UVC + V4L2 配置，`/dev/video0` 只是默认值，实际节点需在目标系统确认。P3737 的 J509 是 120-pin 高密度 16-lane CSI 接口，并非 P3768 的 22-pin FFC；接入 CSI 传感器通常需要转接板、驱动、设备树和 NVIDIA Argus/GStreamer（`nvarguscamerasrc`）。

## Libraries and target requirements

模板默认加载语言基础、文件/JSON、视觉、网络、系统、USB 摄像头、串口与音频库，并使用 `@aily-project/lib-jetson-gpio` 提供与 Orin 40-pin 匹配的 GPIO API，使用 `@aily-project/lib-gstreamer` 构建 Jetson 常见视频管线。

`Jetson.GPIO` 仍要求正确的用户组/udev 权限；Orin Nano/NX 的 GPIO 复用还可能需要 Jetson-IO 或设备树配置。npm 板包不会安装目标端 Python/系统包、修改 pinmux 或授予设备权限。

CUDA、TensorRT、VPI、PyTorch、jetson-utils、jetson-inference 与 jetson-stats 均受 JetPack/镜像版本约束，因此不随空白项目默认加载，用户可按目标环境按需添加。

## Carrier-board scope

SSH/Python 功能可用于采用 Jetson Linux 的第三方 AGX Orin 产品，但本包的 J30、UART、I2C、SPI、PWM、CAN、音频、摄像头和无线能力只按 NVIDIA P3737 参考载板建模。Seeed reComputer 与第三方载板必须对照各自原理图和设备树重新核验。

## Sources

- [Jetson AGX Orin Developer Kit user guide](https://docs.nvidia.com/jetson/agx-orin-devkit/user-guide/latest/index.html)
- [P3737 carrier board specification](https://developer.nvidia.com/assets/embedded/secure/jetson/agx_orin/jetson_agx_orin_devkit_carrier_board_specification_sp)
- [NVIDIA Jetson.GPIO pin data](https://github.com/NVIDIA/jetson-gpio/blob/master/lib/python/Jetson/GPIO/gpio_pin_data.py)
- [Jetson expansion header configuration](https://docs.nvidia.com/jetson/archives/r39.2/DeveloperGuide/HR/ConfiguringTheJetsonExpansionHeaders.html)
- [Jetson camera software architecture](https://docs.nvidia.com/jetson/archives/r36.4/DeveloperGuide/SD/CameraDevelopment/CameraSoftwareDevelopmentSolution.html)

`board.webp` 参考 Seeed/NVIDIA Jetson AGX Orin 开发套件实物顶视图，经透明抠图与等比缩放处理，仅用于识别兼容硬件；NVIDIA 标识及相关权利归 NVIDIA 所有。
