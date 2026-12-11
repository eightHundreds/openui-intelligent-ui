---
name: openui-intelligent-ui
description: 用单文件 JS 渲染 OpenUI Lang 交互界面。用于滑块/表单联动 $变量、SVG 绘图、图表、卡片；agent 写 OpenUI Lang 即可。
---

# OpenUI Intelligent UI

`openui-renderer.js` 是单文件渲染器，自带样式、字体和完整 prompt。把它和本文件放在同一目录。

## CDN

不下载也可以直接用 CDN 上的同一份渲染器：

```html
<!-- 始终最新 -->
<script src="https://cdn.jsdelivr.net/gh/eightHundreds/openui-intelligent-ui@latest/skills/openui-intelligent-ui/openui-renderer.js"></script>

<!-- 固定版本 -->
<script src="https://cdn.jsdelivr.net/gh/eightHundreds/openui-intelligent-ui@v0.1.1/skills/openui-intelligent-ui/openui-renderer.js"></script>
```

加载后同样可以用 `OpenUI.render(...)`、`OpenUI.prompt()` 和 `text/openui` script 标签。

## 流程

1. **取 prompt**：拿到组件签名、`@functions` 和语法规则。
   - 浏览器里：加载 `openui-renderer.js` 后调用 `OpenUI.prompt()`。
   - Node/终端里：`node -e "import('./openui-renderer.js').then(() => console.log(globalThis.OpenUI.prompt()))"`。
   - 完成：输出包含 `root = Col(...)` 和 `Slider(...)` 等签名。
2. **写 OpenUI Lang**：以 `root = Col(...)` 为入口，按位置传参，所有非 root 变量都被引用。
   - 完成：文本能独立渲染，没有未引用变量。
3. **渲染**：优先零代码 script 标签，其次一行 `OpenUI.render(...)`。
   - 完成：页面出现 root 渲染出的内容，滑块或输入控件可操作。
4. **修错误**：按红色面板里的错误码、位置和 hint 修改 Lang。
   - 完成：红色面板消失，`window.__OPENUI_LAST_ERRORS__` 为空。

## 渲染

零代码：

```html
<script src="./openui-renderer.js"></script>

<script type="text/openui">
root = Col([Title("Hello", "lg"), Text("Rendered from OpenUI Lang.")], 12)
</script>
```

渲染器会在 script 标签后插入卡片。指定落点时加 `data-target="#app"`。

一行 JS：

```js
OpenUI.render(`root = Col([Title("Hello", "lg")], 12)`);
```

省略 target 时自动创建 `.openui-root`；也可以传 `"#app"` 或 DOM 元素。

## API

| API | 作用 |
| --- | --- |
| `OpenUI.render(lang, target?)` | 渲染 OpenUI Lang；target 可省略 |
| `OpenUI.renderAll()` | 渲染页面里所有 `text/openui` script 标签 |
| `OpenUI.prompt()` | 返回完整 system prompt |

## OpenUI Lang 规则

- 入口固定为 `root = Col(...)`。
- 参数按位置传递：`Slider($level, 0, 100, 1, "Level", "%")`。
- 每个非 root 变量都要被其他变量引用。
- `$var = 默认值` 声明状态；`Slider`、`Input`、`Select` 的首参传 `$var` 即可双向绑定。
- 颜色用主题 token（`ink`、`muted`、`surface`、`success`、`danger`、`chart1` 到 `chart6` 等）或 CSS 颜色。
- 字符串用 `+` 拼接：`"r = " + radius`。
- 输出纯 OpenUI Lang 文本，第一行就是 `$var = ...` 或 `root = ...`。

## 示例

```text
$level = 60
title = Title("Interactive SVG demo", "lg")
slider = Slider($level, 0, 100, 1, "Level", "%")
radius = 20 + $level / 2
drawing = Svg([Circle(100, 100, radius, "chart1"), SvgText("r = " + radius, 100, 190, 14, "muted", "middle")], "0 0 200 200", "A circle whose radius follows the slider", 220, 220)
root = Col([title, slider, drawing], 16, "start")
```
