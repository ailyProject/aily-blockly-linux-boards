# Radxa ZERO 3W

Radxa ZERO 3W（Rockchip RK3566）Linux Python 开发板包。`state` 为 `todo`：目前提供板卡元数据和 Python 项目模板，尚未完成板上适配与验证。模板以 SSH 运行目标 Linux 系统上的 CPython，入口文件为 `main.py`。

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

连接目标由用户提供 SSH 地址。操作系统需要安装 Python 3、SSH 服务及所用库的依赖；GPIO、串口设备权限和设备树应按实际系统配置。

## Hardware and operating system

- RK3566 为四核 64 位 Cortex-A55，最高 1.6 GHz；内存有 1/2/4/8 GB LPDDR4 版本，支持 microSD 及可选板载 eMMC。Microduck 官方资料没有指定固定内存或 eMMC 容量，本包不假定具体配置。
- 板型为 65 × 30 mm，具有 40-pin 接口、Micro HDMI、USB 2.0 OTG Type-C、USB 3.0 Host Type-C、4-lane MIPI CSI 和无线网络。GPIO 电平为 3.3 V；开发准备文档要求至少 5 V / 2 A 电源。
- Radxa 通用文档使用基于 Debian 的 Radxa OS；Microduck 官方开发板安装文档指定 Radxa Zero 3 与 **Armbian 26.2.1 Minimal**。本包的 SSH / CPython 适配仍需在选用系统上验证，不附带系统镜像或 Microduck 守护进程。
- 摄像头、音频、GPIO、PWM、I²C、SPI 尚无本包已验证的适配，因此相关 `capabilities` 为 `false`。板上存在接口不等于本包已实现对应积木。

## Pin metadata and pending adaptation

`digitalPins`、`pwmPins`、`serialPins`、`i2cPins`、`spiPins` 中的值统一为 **40-pin 排针的物理针脚编号**，标签同时记录 Rockchip 信号名。这些是供后续适配使用的硬件参考元数据，不能直接当作 BCM 编号、Linux 全局 GPIO 编号或 gpiochip line offset。

本包没有可用的 Radxa GPIO 驱动，也没有安装 GPIO、PWM、I²C 或 SPI 积木库。GPIO 操作不可据此视为已支持。Pin 26 为 NC，电源脚、地脚和 NC 均未列入 `digitalPins`。Pin 3/5/27/28 带上拉电阻；Radxa 文档提示其用作普通 GPIO 时表现异常。PWM14 的 M0/M1 是同一控制器的不同复用位置。

UART2_M0 为物理 Pin 8（TX，GPIO0_D1）和 Pin 10（RX，GPIO0_D0）。`/dev/ttyS2` 路径由 Microduck 的 Armbian 配置确认；其他镜像仍需检查实际节点。Radxa 默认调试串口速率为 1500000，UART2 同时是 U-Boot 控制台，不能仅开启串口就作为普通外设总线使用。应按所用镜像的官方步骤处理启动控制台、串口登录服务和权限。

I²C4 M0 为 Pin 27/28，I²C5 M0 为 Pin 31/29；SPI3 M1 为 Pin 19/21/23/24。具体设备节点和复用启用方式取决于系统，本包没有自动配置逻辑。

## Relationship to Microduck

当前 Microduck 官方主线采用 Radxa ZERO 3W，早期 Raspberry Pi Zero 2 W 只用于原型。Microduck 的 `robotd` 独占 `/dev/ttyS2`，以 1 Mbps Dynamixel v2 协议连接 15 个舵机和 `imu_to_dxl` v2 板；通用串口积木不能与运行中的 `robotd` 同时打开该端口。

Microduck 为其 Robot HAT 单独配置 I²C3 M0，使用 Pin 3/5，并提供 `/dev/i2c-pihat` 别名。该设备树是 Microduck 的专用系统配置，不应假定裸 Radxa OS 默认具有相同总线。这份通用板包的 I²C 列表仅记录 Radxa GPIO 表中的 I²C4/5。

## Template libraries

模板依赖均为 `0.0.1`：

- Python 基础：`lib-core`、`lib-core-logic`、`lib-core-loop`、`lib-core-math`、`lib-core-text`、`lib-core-variables`、`lib-datetime`。
- 通用能力：`lib-file`、`lib-json`、`lib-network`、`lib-filesystem`、`lib-serial`。

`lib-serial` 需要在目标环境安装 `pyserial`；其 `/dev/serial0` 默认值应改为实际设备路径。`lib-filesystem` 的温度块读取 `/sys/class/thermal/thermal_zone0/temp`，该节点对应的传感器需在目标系统确认。

后续待办包括 Rockchip GPIO 后端及针脚映射、设备树与权限配置、串口实机验证，以及按需添加摄像头和音频适配。

## Sources

资料核对日期：2026-09-08。

- [Radxa ZERO 3 产品与规格](https://docs.radxa.com/en/zero/zero3)
- [Radxa ZERO 3 硬件接口及完整 GPIO 表](https://docs.radxa.com/en/zero/zero3/hardware-design/hardware-interface)
- [Radxa ZERO 3 开发准备和供电](https://docs.radxa.com/en/zero/zero3/getting-started/preparation)
- [Microduck 开发板安装：Armbian 26.2.1 Minimal](https://github.com/pollen-robotics/microduck/blob/main/docs/robot/install-dev.md)
- [Microduck robotd：当前 Radxa 硬件和总线设计](https://github.com/pollen-robotics/microduck/blob/main/docs/design/robotd-design.md)
- [Microduck 默认配置：串口设备与原型差异](https://github.com/pollen-robotics/microduck/blob/main/deploy/robotd.toml)
- [Microduck Robot HAT 的 I²C3 设备树](https://github.com/pollen-robotics/microduck/blob/main/deploy/audio/i2c3-pihat.dts)

`board.webp` 取自 [Radxa 官方 ZERO 3W 无标注产品图](https://radxa.com/zero/3w/banner_zero3w.webp)，对应 [Radxa 产品页面](https://radxa.com/products/zeros/zero3w/)。取正面实物图顺时针旋转 90°，保留原图透明通道，按树莓派 Zero 的布局导出为 200×200 WebP，板体横向居中、宽 184 像素。图片归 Radxa 所有，保留此来源署名；包内其他文件采用 MIT 许可。
