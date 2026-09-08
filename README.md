# aily-blockly-linux-boards

Python 开发板包，给 aily Blockly 使用。这不是 Arduino 板卡仓库。

| 目录 | npm 包 | 连接方式 | 说明 |
| --- | --- | --- | --- |
| `cybercam` | `@aily-project/board-cybercam` | `ssh`、`serial` | 01Studio CyberCAM K230 |
| `jetson_orin_nano` | `@aily-project/board-jetson_orin_nano` | `ssh` | NVIDIA Jetson Orin Nano / P3768 |
| `jetson_orin_nx` | `@aily-project/board-jetson_orin_nx` | `ssh` | NVIDIA Jetson Orin NX / P3768 |
| `jetson_agx_orin` | `@aily-project/board-jetson_agx_orin` | `ssh` | NVIDIA Jetson AGX Orin / P3737 |
| `raspberrypi_5b` | `@aily-project/board-raspberrypi_5b` | `ssh` | Raspberry Pi 5B / BCM2712 + RP1 |
| `raspberrypi_4b` | `@aily-project/board-raspberrypi_4b` | `ssh` | Raspberry Pi 4B / BCM2711 |
| `raspberrypi_0_2w` | `@aily-project/board-raspberrypi_0_2w` | `ssh` | Raspberry Pi Zero 2 W / RP3A0 + BCM2710A1 |
| `walnutpi_2` | `@aily-project/board-walnutpi_2` | `ssh` | WalnutPi 2B / Allwinner T527 Linux CPython |
| `microduck` | `@aily-project-linux/board-microduck` | `ssh` | Pollen Robotics Microduck / Radxa ZERO 3W / RK3566（todo） |
| `radxa_zero_3w` | `@aily-project-linux/board-radxa_zero_3w` | `ssh` | Radxa ZERO 3W / RK3566 Linux CPython（todo） |

所有模板都显式加载 Python 语言基础，以及文件、JSON、网络和系统能力；硬件入口按平台分流：Raspberry Pi 使用 gpiozero、I²C/SPI 与 Picamera2，Jetson Orin 使用 Jetson.GPIO 与 GStreamer，WalnutPi 2B 使用官方 Blinka 映射，CyberCAM 使用其板载外设拆分包。CUDA/TensorRT/PyTorch、Hailo、IMX500、Build HAT 等外设或版本敏感库不作为空白项目的默认依赖。

Microduck 与 Radxa ZERO 3W 参考树莓派 Zero 的 Python/SSH 结构，模板先提供语言基础与通用文件、网络、系统、串口能力，GPIO 和机器人专用功能待适配。Microduck 的内部电机串口由官方 `robotd` 服务管理，详细边界与官方资料见各包的 `readme.md`。

积木库见 [aily-blockly-linux-libraries](https://github.com/ailyProject/aily-blockly-linux-libraries)。

## 开发

把本仓库和 `aily-blockly`、`aily-blockly-linux-libraries` 放在同一级目录。开发版会从兄弟仓库读取未发布板卡。

板卡模板中的显式依赖不会绕过积木库的兼容性过滤。新增或修改 `board.type` 时，还必须在 `aily-blockly-linux-libraries` 对应包的 `compatibility.type` 中登记同一类型，否则库管理器会隐藏或拒绝这些依赖。

`board.type` 使用 `厂商:SoC:板型` 格式，新增 SoC 或板型无需修改生成脚本。生成 `info.json` 时，已知 SoC 可自动补充硬件信息；未知 SoC 直接使用 `type` 的第二段作为型号，省略未知的架构、核心数和频率，不会因此报错。可运行 `node .scripts/generate-info.js --all --dry-run` 预览所有板卡的元数据。

```text
<repo>/aily-blockly
<repo>/aily-blockly-linux-boards
<repo>/aily-blockly-linux-libraries
```

```powershell
npm test
```

正式用户仍然只从远程 `boards-linux.json` + npm 获取板卡。本仓库发布后需要同步：

1. npm 包
2. 远程 `boards-linux.json` 目录条目
3. 远程 `imgs/boards/*.webp`
