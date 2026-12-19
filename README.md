# 南邮教务 · Miuix

南京邮电大学教务系统的非官方 Tampermonkey 脚本。首页显示本周课表和常用功能，支持按周次查看课程、导出单页 PDF、查询成绩、查看选课信息、筛选空闲教室和填写学生评价。

**[安装用户脚本](https://raw.githubusercontent.com/WiIIiamWei/njupt-jwglxt-enhanced/main/dist/njupt-miuix.user.js)**　·　[下载发行版](https://github.com/WiIIiamWei/njupt-jwglxt-enhanced/releases/latest)　·　[使用说明](docs/guide.md)　·　[反馈问题](https://github.com/WiIIiamWei/njupt-jwglxt-enhanced/issues)

![工作台首页，左侧为功能入口，右侧为本周课表](docs/images/home.png)

上图及下方预览均来自本地模拟页面。

## 安装与恢复

1. 在浏览器中安装并启用 Tampermonkey。
2. 点击上方的「安装用户脚本」。如果浏览器下载了文件，可在 Tampermonkey 管理面板中从文件导入 `njupt-miuix.user.js`。更新时只保留一个启用的副本。
3. 通过学校统一认证进入教务系统。校内直连时允许扩展访问 `jwglxt.njupt.edu.cn`，通过 WebVPN 使用时允许扩展访问 `vpn.njupt.edu.cn`。刷新已打开的教务页面即可生效。
4. 如需恢复学校原版界面，在 Tampermonkey 中停用脚本并刷新页面。

> **选课后请到原版系统核对结果。** 脚本可能因学校页面改动、网络延迟或解析错误而显示不完整。请核实已选课程、教学班、志愿顺序和提交状态。最终记录以学校教务系统为准。

## 功能预览

| [按周次查看课表](docs/images/calendar.png) | [成绩列表与绩点底纹](docs/images/grades.png) |
| --- | --- |
| ![按日期和节次显示教师与教室](docs/images/calendar.png) | ![成绩列表，标注未计入绩点的课程](docs/images/grades.png) |

- **课表**支持周历、日程、列表、单双周、手动校正开学日与节次时间。首页按北京时间匹配学校提供的教学周日期。
- **成绩**支持卡片、排序和学分加权统计。全校任选课不计入均分，绩点为零的全校任选课显示满格蓝底。重修与补考的统计口径可能与学校不同。
- **自主选课**保留原站的查询、志愿排序与选退课操作。选课页面不显示绩点，也不额外查询成绩。宽屏并排显示可选和已选课程，手机上可打开底部抽屉。
- **学生评价**按原表单的选项顺序生成 Miuix 选择条，支持拖动、点击文字和键盘操作。「一键检查」可提示漏评和整份表单选择相同的情况。可查看[桌面预览](docs/images/evaluation.png)和[手机预览](docs/images/evaluation-mobile.png)。
- **移动端**支持[空闲教室筛选](docs/images/rooms-mobile.png)、[已选课程抽屉](docs/images/selection-mobile.png)和[课表字段开关](docs/images/settings-mobile.png)。

## 数据与权限

脚本匹配教务系统的 HTTP 和 HTTPS 页面，以及学校 WebVPN 在 8443 端口提供的教务系统路径。其他 WebVPN 应用不在匹配范围内。教务登录页保留原表单与加密提交流程并重绘为 Miuix 界面，统一身份认证沿用学校原有流程。脚本会在已登录的会话内按需查询校内数据，包括教学周、成绩和可选课程。自主选课会逐批读取当前条件下的课程，没有自动选课或退课功能。

收藏、日期校正和提醒状态等设置保存在浏览器本地。脚本使用 `unsafeWindow` 与学校页面已有的表格、图表及部分查询控件交互。代码和界面依赖均已打包，运行时不依赖第三方 CDN。导出课表在浏览器内完成。

提交问题时，请附上页面名称、操作步骤、浏览器和脚本版本。**请先遮挡姓名、学号、二维码、成绩、课表和认证信息**，不要提交 Cookie、完整请求记录或带登录参数的网址。

## 从源码构建

使用 Node.js 22 或更高版本和 npm。在仓库根目录运行以下命令。

```sh
npm ci
npm run build
```

构建产物为 [dist/njupt-miuix.user.js](dist/njupt-miuix.user.js)，保留函数名和第三方许可声明。修改时请编辑 [src](src) 中的源码，脚本元数据位于 [src/meta.txt](src/meta.txt)。

## 本地测试

测试通过模拟页面和本地请求拦截运行，无需使用教务账号。Chromium 测试优先使用 `CHROME_PATH` 指定的可执行文件，其次尝试 `/usr/bin/chromium`。未安装系统 Chromium 时可使用 Playwright 提供的浏览器。

```sh
npx playwright install chromium
npm test
```

Linux 上如果已安装 `/usr/bin/firefox`，还可运行 `npm run test:firefox`。测试生成的截图、PDF 和临时浏览器配置已排除在版本控制之外。

## 许可

项目原创代码采用 [MIT 许可证](LICENSE)。[Vue](https://github.com/vuejs/core)、miuix-vue 等第三方依赖各自遵循原许可证。构建时对 miuix-vue 的全局主题处理做了隔离，修改说明及依赖许可全文收录在发行脚本末尾。
