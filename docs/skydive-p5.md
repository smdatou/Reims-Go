# Windows 上的 Skydive P5 基线

这个分支保留个人使用的 `85d71eb-p5`，沿用 Reims-Go 的手动导入和运行时选择功能。自动更新源和默认插件开关不变。客户端代码、运行时源码和实际部署分别管理。

| 组件 | 坐标 | 用途 |
| --- | --- | --- |
| 客户端 | [smdatou/Reims-Go](https://github.com/smdatou/Reims-Go) 的 `main`，基点 `cf3566f153053d51eb10554256d77a413bd2ead2` | 本地分支 `smdatou/skydive-p5` |
| 运行时 | [steelbrain/reims-vgpu](https://github.com/steelbrain/reims-vgpu/commit/85d71eb0220e3e71d7670c792057a36fe324b54c) | 相邻目录 `../reims-vgpu` 的同名本地分支，提交 `b50160f9da14acc6fcda625385f6f79a4f0c30b1` |
| 窗口行为参考 | [reims-go/reims-vgpu](https://github.com/reims-go/reims-vgpu/commit/5f9b7b0933a5de6bd6693756f9bea7edf3f0fe59) | 移植文本和文件拖拽、可选宿主输入、捕获与释放、关闭请求和固定分辨率 |
| 打包检查 | [Windows 运行时维护脚本](https://github.com/reims-go/reims-vgpu/tree/652c049fbb2a7e6b9dd429882f0067b00aa6525d/packaging/windows-runtime) | 使用轻量 alpha 检查，缺少独立调试符号及 MSYS2 源码包，不作为 stable 发布 |

运行时的本地 Git 提交和远端引用分开保存。仅克隆客户端无法取得这份运行时改动。迁移时请同时保留运行时的个人分支或 Git bundle、P5 对应的两个压缩包，以及重新打包需要的 P1 基础包。运行时仓库中的 `packaging/reims-go/README.md` 说明了构建依赖和校验步骤。P1 适配器同时保留上游哈希 QMP 端点和客户端所用的 `qmp.sock`。不需要自行追加第二条启动参数。

## 核对现有部署

在客户端仓库根目录执行下面的只读检查。设置 `$env:REIMS_GO_DATA_ROOT` 为自己的数据目录，按需选用参数。脚本没有安装、联网或启动行为。

```powershell
$data = $env:REIMS_GO_DATA_ROOT
node scripts/verify-skydive-p5.mjs --repo ..\reims-vgpu
node scripts/verify-skydive-p5.mjs --archives "$data\downloads\skydive-85d71eb\p5" --installed "$data\runtimes\85d71eb-p5"
```

校验值对应最初部署的两个文件、安装清单以及本地运行时 Git 树。重新打包会改变时间戳和校验值。后续开发请用新的修订号，保留 P5 原件。校验工具只认可这次基线。

## 在已有的 Reims-Go 上切换

仅在需要导入或回退时操作。先正常关闭虚拟机，确认 `$data` 和客户端可执行文件位置正确。已安装版本直接用 `runtime use` 即可。

```powershell
$client = Join-Path (Split-Path -Parent $data) 'reims-go.exe'
& $client --data-root $data runtime list
# 首次导入 P5
& $client --data-root $data runtime install "$data\downloads\skydive-85d71eb\p5\reims-runtime-win-x64-85d71eb-p5.tar.zst"
# 需要回退且 P1 已安装时，单独运行下一行
# & $client --data-root $data runtime use 85d71eb-p1
```

## 键盘、剪贴板和视频

- 使用 macOS 本机输入法时，在“插件 → 内置插件”关闭“宿主输入服务与 IME 桥接”。保留 Guest Tools 和双向“剪贴板互通”。正常关机后重新启动，登录 macOS 后用户态剪贴板服务才会运行。宿主输入桥开启时，Windows 拼音可能在登录前截获实体按键。
- 本分支也让挂起恢复路径遵守输入桥开关。P5 本身没有声明挂起能力。模拟用例已验证，支持挂起的运行时仍待真机验证。
- 对于出现缩放绿屏的 x86 macOS 26 账户，可先运行配套运行时目录的 `sentinel.rb` 合成像素探针。仅在确有问题时在来宾端使用 `pixel-transfer.sh`。该工具显式修改当前账户的 CoreMedia 偏好，可能影响其他应用。切换 Windows 运行时不会撤销这项偏好。
- 原环境在 P1 配合上述偏好时通过了 Skydive 操作验证。P5 做过安装校验，未完成输入法和 Skydive 联合实测。USB 设备分配、Mac 账户、SSH 材料和虚拟磁盘均不随 Git 分支迁移。
