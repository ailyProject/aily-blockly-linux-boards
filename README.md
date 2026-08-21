# aily-blockly-linux-boards

Python 开发板包，给 aily Blockly 使用。这不是 Arduino 板卡仓库。

| 目录 | npm 包 | 运行时 | 说明 |
| --- | --- | --- | --- |
| `cybercam` | `@aily-project/board-cybercam` | `canmv-k230` | 01Studio CyberCAM K230 / CanMV USBDBG |
| `raspberrypi_5b` | `@aily-project/board-raspberrypi_5b` | `linux-ssh` | Raspberry Pi 5B / BCM2712 + RP1 |
| `raspberrypi_4b` | `@aily-project/board-raspberrypi_4b` | `linux-ssh` | Raspberry Pi 4B / BCM2711 |
| `raspberrypi_0_2w` | `@aily-project/board-raspberrypi_0_2w` | `linux-ssh` | Raspberry Pi Zero 2 W / RP3A0 + BCM2710A1 |
| `walnutpi_2` | `@aily-project/board-walnutpi_2` | `linux-ssh` | WalnutPi 2B / Allwinner T527 Linux CPython |

Raspberry Pi Zero 2 W/4B/5B 与 WalnutPi 2B 模板使用当前拆分包 `@aily-project/lib-core`、`lib-vision`、`lib-network`、`lib-filesystem`、`lib-camera`、`lib-gpio`、`lib-serial` 和 `lib-audio`。CyberCAM 保留自己的 CanMV 配套依赖。

积木库见 [aily-blockly-linux-libraries](https://github.com/ailyProject/aily-blockly-linux-libraries)。

## 开发

把本仓库和 `aily-blockly`、`aily-blockly-linux-libraries` 放在同一级目录。开发版会从兄弟仓库读取未发布板卡。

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
