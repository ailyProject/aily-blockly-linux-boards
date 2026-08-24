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

所有 Linux 板卡模板都显式依赖 Python 程序结构库 `@aily-project/lib-core`，以及逻辑、循环、数学、文字、变量和日期时间基础库（`lib-core-*`、`lib-datetime`）。Jetson Orin、Raspberry Pi Zero 2 W/4B/5B 与 WalnutPi 2B 再按板卡能力加载通用 Linux 功能库；CyberCAM 使用 `lib-cybercam`、`lib-cybercam-gpio`、`lib-cybercam-cv` 和 `lib-serial` 等当前拆分包。

积木库见 [aily-blockly-linux-libraries](https://github.com/ailyProject/aily-blockly-linux-libraries)。

## 开发

把本仓库和 `aily-blockly`、`aily-blockly-linux-libraries` 放在同一级目录。开发版会从兄弟仓库读取未发布板卡。

板卡模板中的显式依赖不会绕过积木库的兼容性过滤。新增或修改 `board.type` 时，还必须在 `aily-blockly-linux-libraries` 对应包的 `compatibility.type` 中登记同一类型，否则库管理器会隐藏或拒绝这些依赖。

```text
<repo>/aily-blockly
<repo>/aily-blockly-linux-boards
<repo>/aily-blockly-linux-libraries
```

```powershell
npm test
```

正式用户仍然只从远程 `boards.json` + npm 获取板卡。本仓库发布后需要同步：

1. npm 包
2. 远程 `boards.json` 目录条目
3. 远程 `imgs/boards/*.webp`
