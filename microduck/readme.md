# Microduck

Pollen Robotics Microduck 双足机器人的 Linux/Python 开发板包，参考 `raspberrypi_0_2w` 的包结构，当前主板为 Radxa ZERO 3W（Rockchip RK3566）。对应的通用主板包见 [`radxa_zero_3w`](../radxa_zero_3w/readme.md)。

`package.json` 的 `state` 为 `todo`：本包登记硬件、Python/SSH 项目模板和资料；机器人控制积木、传感器访问与实机运行尚待适配验证。

## 项目与连接

| 配置 | 值 |
| --- | --- |
| npm 包 | `@aily-project-linux/board-microduck` |
| 开发板类型 | `rockchip:rk3566:microduck` |
| 核心 / 模式 | `linux:python` / `python` |
| 连接 | SSH；用户提供主机地址与登录信息 |
| Python 入口 | `main.py`，目标机需要 CPython |
| 文件传输 | SFTP |
| 模板工作区 | `python_start`、`python_forever` |

官方开发板安装文档目前选择 Radxa Zero 3 的 Armbian 26.2.1 Minimal 镜像。SSH/CPython 需在目标系统预先准备；安装此 npm 包不会烧录系统或安装 Microduck 官方服务。

## 硬件与适配边界

- 主板：Radxa ZERO 3W / RK3566，64 位四核 Cortex-A55。RAM 与 eMMC 容量取决于实物型号，本包不固定容量。
- 整机配备 15 个电机、摄像头、测距传感器和 IMU；官方运行栈负责运动策略及传感器管理。`capabilities` 表示硬件配置，不表示这些能力已具备 Blockly 驱动。
- 官方 `robotd.toml` 指定 `/dev/ttyS2` 为舵机与 `imu_to_dxl` 共用总线，控制循环为 50 Hz。该串口由 `robotd` 管理，不作为通用串口下拉选项。
- UART2_M0 位于主板物理 Pin 8（TX，GPIO0_D1）和 Pin 10（RX，GPIO0_D0）。这些不是树莓派 BCM14/15。
- 整机 HAT 使用了主板接口，尚未核定可供用户扩展的空闲引脚，因此 GPIO、PWM、I²C、SPI 与板载 LED 下拉项暂为空。裸板引脚资料见 Radxa 包。
- 官方源码指出早期原型使用 Raspberry Pi Zero 2 W；本包针对当前 Radxa 硬件，不加载树莓派 GPIO、gpiozero 或 Picamera2 专用依赖。

## 模板依赖

模板加载 Python 语言基础、日期时间、文件、JSON、网络、系统命令和串口库。串口库用于用户自行配置的外部设备，不能套用其 `/dev/serial0` 默认值访问 Radxa，也不应与 `robotd` 同时打开内部电机总线。

`lib-serial` 需要目标环境安装 `pyserial`。`lib-filesystem` 的温度块读取 `/sys/class/thermal/thermal_zone0/temp`，该节点代表的传感器需在目标系统确认。摄像头、音频、视觉、GPIO 和机器人专用控制不作为默认依赖，需后续验证驱动与官方服务接口。

## 资料来源

资料核对日期：2026-09-08。

- [Microduck 官方产品页](https://pollen-robotics.com/microduck/)
- [Microduck 官方仓库](https://github.com/pollen-robotics/microduck)
- [开发板系统安装](https://github.com/pollen-robotics/microduck/blob/main/docs/robot/install-dev.md)
- [主板、串口与控制频率配置](https://github.com/pollen-robotics/microduck/blob/main/deploy/robotd.toml)
- [robotd 设计](https://github.com/pollen-robotics/microduck/blob/main/docs/design/robotd-design.md)
- [Radxa ZERO 3 硬件接口](https://docs.radxa.com/en/zero/zero3/hardware-design/hardware-interface)

`board.webp` 使用本次任务提供的 `microduck/microduck.webp` 图片。
