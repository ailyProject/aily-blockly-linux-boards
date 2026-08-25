# NVIDIA Jetson Orin NX

面向 Jetson Orin NX 8GB/16GB 模组与 NVIDIA P3768-0000 参考载板的 Linux Python 板卡包，通过 SSH 在 Jetson Linux 上运行 CPython 项目。NVIDIA 不单独销售名为“Orin NX Developer Kit”的套件；本配置明确表示 Orin NX 模组安装在 P3768 参考载板上。项目入口为 `main.py`。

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

- Orin NX 与 Orin Nano 在 P3768 上使用同一套 40-pin 映射。下拉值采用 NVIDIA Jetson.GPIO 的 BCM 兼容编号；标签同时标出物理 `Pin` 编号。Pin 3/5、8/10、27/28 是默认 SFIO，不作为普通数字 GPIO 列出。
- 所有信号均为 3.3V。多数信号经过电平转换器，驱动能力有限；不要连接 5V 逻辑，也不要直接驱动 LED、继电器或电机。
- 载板 I2C1 使用 Pin 3/5，当前通常枚举为 `/dev/i2c-7`；载板 I2C0 使用 Pin 27/28，当前通常为 `/dev/i2c-1`。板包的机器值因此使用 `I2C7`/`I2C1`，以便 SMBus 代码打开正确节点；Linux 编号仍可能随 JetPack 与设备树变化，上板前需核实。
- UART1 使用 Pin 8/10；当前 JetPack 6/7 通常枚举为 `/dev/ttyTHS1`，JetPack 5 常见 `/dev/ttyTHS0`，两者都已作为候选项提供。运行时仍需用 `dmesg | grep 3100000.serial` 确认实际设备。
- SPI0 使用 Pin 19/21/23/24/26，SPI1 使用 Pin 37/22/13/18/16。载板命名与 SoC/Jetson-IO 命名不同：Header SPI0 对应 `spi1`，Header SPI1 对应 `spi3`，Header I2S0 对应 `i2s2`/DAP2。PWM1/PWM7/PWM5 分别位于 Pin 15/32/33；这些复用功能必须先用 Jetson-IO 或设备树配置。
- Orin NX 模组本身不集成 Wi-Fi/蓝牙，因此能力默认关闭；若 P3768 的 M.2 Key-E 插槽安装了无线模块，Linux 网络功能仍可正常使用。电源指示灯不是用户 GPIO，因此 `builtinLed` 为空。
- `audioOutput: true` 仅表示 DisplayPort HDA 音频；载板没有扬声器、3.5mm 模拟输出、麦克风或 ADC。录音需要 USB 或外接 I2S codec，并为 I2S 配置 pinmux/设备树；播放设备需按 `/proc/asound/cards` 核实。

## Camera

模板中的通用摄像头积木按 USB UVC + V4L2 配置，`/dev/video0` 只是默认值，实际节点需在目标系统确认。P3768 另有两个 22-pin MIPI CSI 接口；CSI 摄像头通常需要传感器驱动、设备树覆盖和 NVIDIA Argus/GStreamer（`nvarguscamerasrc`），不等价于固定的 `/dev/video0`。

## Libraries and target requirements

模板默认加载语言基础、文件/JSON、视觉、网络、系统、USB 摄像头、串口与音频库，并使用 `@aily-project/lib-jetson-gpio` 提供与 Orin 40-pin 匹配的 GPIO API，使用 `@aily-project/lib-gstreamer` 构建 Jetson 常见视频管线。

`Jetson.GPIO` 仍要求正确的用户组/udev 权限；Orin Nano/NX 的 GPIO 复用还可能需要 Jetson-IO 或设备树配置。npm 板包不会安装目标端 Python/系统包、修改 pinmux 或授予设备权限。

CUDA、TensorRT、VPI、PyTorch、jetson-utils、jetson-inference 与 jetson-stats 均受 JetPack/镜像版本约束，因此不随空白项目默认加载，用户可按目标环境按需添加。

## Carrier-board scope

SSH/Python 功能可用于采用 Jetson Linux 的第三方 Orin NX 产品，但本包的 40-pin、UART、I2C、SPI、PWM 和摄像头能力只按 NVIDIA P3768 参考载板建模。Seeed reComputer 与第三方载板必须对照各自原理图和设备树重新核验。

## Sources

- [Jetson Orin modules and developer kits](https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/jetson-orin/)
- [P3768 carrier board specification](https://developer.nvidia.com/downloads/assets/embedded/secure/jetson/orin_nano/docs/jetson_orin_nano_devkit_carrier_board_specification_sp.pdf)
- [NVIDIA Jetson.GPIO pin data](https://github.com/NVIDIA/jetson-gpio/blob/master/lib/python/Jetson/GPIO/gpio_pin_data.py)
- [Jetson expansion header configuration](https://docs.nvidia.com/jetson/archives/r39.2/DeveloperGuide/HR/ConfiguringTheJetsonExpansionHeaders.html)

`board.webp` 参考 P3768 载板和 Seeed/NVIDIA Jetson Orin NX 模组产品图生成，经透明抠图与等比缩放处理，仅用于识别兼容硬件；NVIDIA 标识及相关权利归 NVIDIA 所有。
