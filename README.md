# aily-blockly-linux-boards

Linux Python 开发板包，给 aily Blockly 的 `linux-ssh` / `linux-serial-shell` 运行时使用。

这不是 Arduino 板卡仓库，也不包含 CyberCAM K230 / CanMV。

| 目录 | npm 包 | 运行时 |
| --- | --- | --- |
| `raspberrypi` | `@aily-project/board-raspberrypi` | `linux-ssh` |
| `walnutpi` | `@aily-project/board-walnutpi` | `linux-ssh` |
| `walnutpi_serial` | `@aily-project/board-walnutpi_serial` | `linux-serial-shell` |

模板依赖 `@aily-project/lib-python-core` 和 `@aily-project/lib-linux-python`，见 [aily-blockly-linux-libraries](https://github.com/ailyProject/aily-blockly-linux-libraries)。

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
