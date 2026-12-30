# 从源码构建医定行

[项目首页](../README.md) · [使用手册](USER_GUIDE.md) · [贡献指南](../CONTRIBUTING.md)

## 先构建共享页面

下载并解压源码后，进入包含 `build.py` 的目录。使用 Git 时也可以直接克隆仓库。

```sh
git clone https://github.com/3454598395-eng/yidingxing.git
cd yidingxing
python3 build.py
```

构建只用 Python 标准库，建议使用 Python 3.12。以下脚本按 macOS 和 Bash 编写。在 Windows 上单独构建网页可尝试 `py -3 -X utf8 build.py`。构建会覆盖下表中的文件，请修改源文件。

| 生成文件 | 使用方式 |
| --- | --- |
| `build/standalone.html` | 用桌面 Chrome 直接打开，包含本地识字资源。 |
| `index.html` | 各安装版共用的页面。 |
| `web/Campus41.json` | 安装版所需的校园适配脚本，由源码生成，不含个人课程记录。 |

第一次尝试建议使用 [题库](../examples/questions.json) 和 [阅读样例](../examples/lake-notes.pdf)。切换平台或测试版本前，先用「完整备份与恢复」导出数据并在应用外保存，用测试设备或独立浏览器配置进行开发。不要用开发包覆盖日常使用的应用。

## 安装版

以下命令均在项目根目录执行。修改 `web/` 或 `third_party/` 后先重新运行 `python3 build.py`。原生工具只打包当前页面。仓库不提供分发证书、个人描述文件或发行密钥。

### iPhone 和 iPad

需要 macOS、完整 Xcode 和相应 SDK。部署目标为 iOS 17。可直接在 Xcode 打开 `YiDingXing.xcodeproj`，选择 YiDingXing 方案和模拟器运行。项目已生成，只有按 `project.yml` 重新生成时才需要 XcodeGen。

```sh
bash tools/ios.sh
```

输出到 `build/ios/Build/Products/Debug-iphonesimulator/YiDingXing.app`。模拟器构建不需要开发者签名，不能安装到实体手机。

```sh
bash tools/ipa.sh
```

输出为 `build/YiDingXing.ipa`，脚本检查包结构和 arm64 架构。包只带本地临时签名，仍需使用自己的签名方式（如 AltStore）完成设备安装。自行分发时请另行配置标识和签名。

### macOS

需要 Apple 芯片、macOS 13 或更新版本和 Xcode 工具链。

```sh
bash tools/mac.sh
```

输出为 `build/医定行.app`，面向 arm64，使用本地临时签名，未公证。

### Android

目标设备为 Android 9 或更新版本。使用 JDK 21 和 Android SDK。脚本默认使用平台 34、Build Tools 35.0.0 和 `~/.android/debug.keystore`。确保 `java`、`javac`、`zip` 和 `unzip` 在 PATH 中。SDK 位置可以通过 `ANDROID_HOME` 或 `ANDROID_SDK_ROOT` 指定。

```sh
bash tools/android.sh
```

若没有默认调试密钥，可在本地为测试单独创建一个。此命令使用公开的 Android 调试口令，仅限测试。请勿将它用于正式签名。

```sh
mkdir -p build
export DEBUG_KEYSTORE="$PWD/build/local-debug.keystore"
keytool -genkeypair -keystore "$DEBUG_KEYSTORE" -storepass android -keypass android \
  -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 365 \
  -dname "CN=Android Debug,O=Android,C=US"
bash tools/android.sh
```

保留本机调试密钥以便下次覆盖测试。调试包在 `build/YiDingXing.apk`。可用 `ANDROID_BUILD_TOOLS` 和 `ANDROID_PLATFORM` 覆盖 SDK 版本。若系统提示签名冲突，请先备份旧数据，避免直接卸载。

## 测试

自动化测试使用 Node.js 20 以上版本（本地验证使用 Node.js 24）、npm 和已安装的桌面版 Google Chrome。`playwright-core` 不会自动安装浏览器。首次安装依赖需要联网。

```sh
npm ci --ignore-scripts
npm run test:logic
npm test
npm run test:4.8
```

- `test:logic` 快速检查导入、迁移、服务逻辑和加载。`npm test` 已包含它，再覆盖答题、备份、阅读和模拟 AI 请求等。
- `test:4.8` 串行运行多个版本的回归用例，涵盖森林、导航、校园适配、对话和阅读，耗时较长。请从项目根目录执行。测试通过无法证明真实学校页面仍兼容，也无法代替真机验收。
- 使用虚构数据与测试替身。请勿把校园账号、真实密钥、真实题库或完整备份写入测试。历史版本的专项脚本可能需要额外样例，请先阅读对应脚本。

## 源码地图

| 路径 | 从哪里开始 |
| --- | --- |
| `web/` 和 `build.py` | 共享 HTML、CSS、JavaScript 和内联资源的打包顺序。 |
| `ios/`、`mac/`、`android/` | 原生窗口、页面桥接、文件和系统能力。 |
| `tools/`、`art/` | 打包和素材制作工具。常规构建直接使用已包含的资源。 |
| `tests/`、`examples/` | 回归脚本、固定测试文件和演示资料。 |
| `third_party/` | 随附组件和许可证，见[第三方声明](../THIRD_PARTY_NOTICES.md)。 |
| `extras/`、`enhanced.yml`、`YiDingPlus.xcodeproj` | 扩展工程，不参与以上默认构建。 |

如遇文件缺失，先检查是否使用了完整源码，再运行 `python3 build.py`。Apple 平台若提示找不到 SDK，请检查 `xcodebuild -version` 和 `xcode-select -p`。Android 遇到缺少构建文件时按脚本打印的路径检查 SDK 和调试密钥。
