# openui-intelligent-ui

把 OpenUI Lang 渲染成交互式界面的单文件渲染器，按 Agent Skill 的方式分发。

`openui-renderer.js` 内置 React、`@openuidev/intelligent-ui-library` 的 52 个组件、KaTeX 样式与字体，以及完整的 OpenUI prompt。浏览器里加载一个 JS 就能渲染，不需要构建工具，也不需要联网。

适合：

- 滑块、输入框绑定 `$变量`，改值后实时重算界面
- SVG 绘图、图表、卡片、布局
- 让 agent 只输出几十行 OpenUI Lang，而不是反复生成 HTML 样板

## 快速开始

CDN（始终最新）：

```html
<script src="https://cdn.jsdelivr.net/gh/eightHundreds/openui-intelligent-ui@latest/skills/openui-intelligent-ui/openui-renderer.js"></script>
```

固定版本：

```html
<script src="https://cdn.jsdelivr.net/gh/eightHundreds/openui-intelligent-ui@v0.1.1/skills/openui-intelligent-ui/openui-renderer.js"></script>
```

本地使用：

```html
<script src="./openui-renderer.js"></script>
```

零代码渲染，渲染器会在 script 标签后插入卡片：

```html
<script type="text/openui">
root = Col([Title("Hello", "lg"), Text("Rendered from OpenUI Lang.")], 12)
</script>
```

也可以指定落点：

```html
<script type="text/openui" data-target="#app">
root = Col([Title("Hello", "lg")], 12)
</script>
```

或者一行 JS：

```js
OpenUI.render(`root = Col([Title("Hello", "lg")], 12)`);
```

省略 target 时自动创建 `.openui-root`；也可以传 `"#app"` 或 DOM 元素。

## 目录结构

```text
skills/openui-intelligent-ui/
├── SKILL.md             # 给 agent 的使用说明
└── openui-renderer.js   # 构建产物，单文件 IIFE
build/
├── build-bundle.mjs     # 构建脚本
└── entry.js             # 渲染器入口
examples/
└── company-home-proxy.oui
```

`SKILL.md` 常驻技能目录，构建只覆盖 `openui-renderer.js`，不会删除或重建技能文件。

## 构建

```bash
pnpm install
pnpm build
```

输出：

```text
skills/openui-intelligent-ui/openui-renderer.js
```

## API

加载后通过 `globalThis.OpenUI` 使用，同时挂载了别名 `__IntelligentUI`。

| API | 作用 |
| --- | --- |
| `OpenUI.render(lang, target?, options?)` | 渲染 OpenUI Lang；target 可省略 |
| `OpenUI.renderAll()` | 渲染页面里所有 `text/openui` script 标签 |
| `OpenUI.prompt()` | 返回完整 system prompt |
| `OpenUI.promptText` | prompt 字符串本体 |
| `OpenUI.version` | 当前构建版本 |

`render` 返回 `{ ready, rerender(nextLang), unmount() }`。

常用 options：

| 选项 | 作用 |
| --- | --- |
| `showErrors` | 设为 `false` 时不显示红色错误面板 |
| `onError(errors)` | 接收解析/渲染错误 |
| `onStateUpdate(state)` | 接收 `$变量` 状态变化 |
| `initialState` | 指定初始状态 |
| `onParseResult(result)` | 接收解析结果 |

渲染错误会显示在红色面板，同时写入 `window.__OPENUI_LAST_ERRORS__`。

## 获取 prompt

浏览器：

```js
const prompt = OpenUI.prompt();
```

Node / 终端：

```bash
node -e "import('./openui-renderer.js').then(() => console.log(globalThis.OpenUI.prompt()))"
```

prompt 包含组件签名、`@functions` 规则和语法说明，agent 拿到后就能写 OpenUI Lang。

## OpenUI Lang 示例

```text
$level = 60
title = Title("Interactive SVG demo", "lg")
slider = Slider($level, 0, 100, 1, "Level", "%")
radius = 20 + $level / 2
drawing = Svg([Circle(100, 100, radius, "chart1"), SvgText("r = " + radius, 100, 190, 14, "muted", "middle")], "0 0 200 200", "A circle whose radius follows the slider", 220, 220)
root = Col([title, slider, drawing], 16, "start")
```

拖动滑块时，`$level` 变化会触发 `radius` 重算，SVG 圆和文字实时更新。

## 规则速记

- 入口固定为 `root = Col(...)`。
- 参数按位置传递，例如 `Slider($level, 0, 100, 1, "Level", "%")`。
- 每个非 root 变量都要被其他变量引用。
- `$var = 默认值` 声明状态；`Slider`、`Input`、`Select` 的首参传 `$var` 即可双向绑定。
- 颜色用主题 token（`ink`、`muted`、`surface`、`success`、`danger`、`chart1` 到 `chart6` 等）或 CSS 颜色。
- 字符串用 `+` 拼接，例如 `"r = " + radius`。

## CDN 缓存

- `@latest` 指向最新 tag，CDN 缓存约 12 小时。
- `@v0.1.1` 这类固定版本永久缓存，不会变。
- 需要立即刷新：

```bash
curl https://purge.jsdelivr.net/gh/eightHundreds/openui-intelligent-ui@latest/skills/openui-intelligent-ui/openui-renderer.js
```
