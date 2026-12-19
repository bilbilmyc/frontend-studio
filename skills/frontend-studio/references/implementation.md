# 工程接入与继承

先读当前项目 AGENTS.md、设计记录、依赖、主题变量、相邻组件和可运行页面。记录缺失时优先从项目实现总结可验证事实，别把自己的推断写成用户决定。遇到冲突，解释具体冲突，按本轮范围处理。选用本技能不会自动授权迁移框架或重做视觉。

## 接入方式

工程选择和包管理器按[工程初始化规范](engineering.md)执行。已有项目优先将预设角色映射到已有变量。已有 Tailwind 或组件库时复用其配置和封装。网页和桌面 WebView 都要在真实目标窗口验证。

在选择新预设并获准实现时，从技能根目录执行以下命令，输出路径指向用户项目的**新文件**。使用 Python 3.10 或更新版本。命令不联网，不改依赖。脚本拒绝覆盖已有文件。

```text
python scripts/export_style.py --preset apple --out "<project>/src/styles/studio.css"
python scripts/export_style.py --preset linear --tokens-only --out "<project>/src/styles/studio-tokens.css"
```

导出内容只包含所选预设，完整模式再按顺序附带 [base.css](../assets/base.css)、[layouts.css](../assets/layouts.css)、[components.css](../assets/components.css)、[options.css](../assets/options.css) 与选中预设的 finish.css（若有）。也可按顺序手动复制所需部分。一次只载入一套根变量，主题用 html 的 data-theme 切换。在已有体系里按需适配，不同时维护多套组件。导出文件首行包含版本和预设，个性化覆盖放在项目内单独的样式层。

```html
<main class="fs-app">
  <section class="fs-layout" data-layout="tool">
    <header class="fs-bar"><h1 class="fs-title">转换图片</h1></header>
    <label>选择图片<input type="file" class="fs-field" accept="image/*"></label>
    <footer class="fs-foot"><button class="fs-button" data-kind="primary">转换</button></footer>
  </section>
</main>
```

这是类名用法片段。正式页面须接入业务、状态、键盘和无障碍行为。布局由 .fs-layout 的直接子元素按阅读顺序组成。顶部 .fs-bar 与底部 .fs-foot 跨全宽。视需要增加 data-media 或 data-nav。另有 .fs-gallery、.fs-heading、.fs-caption、.fs-panel、.fs-table、.fs-field、.fs-menu、.fs-dialog、.fs-state[data-state=error]。主按钮用 data-kind=primary，次操作默认或 quiet。真实组件优先使用原生元素或已有的可访问交互控件。容器查询在 850px 内转为单列，折叠与返回位置由产品实现。

## 独立选择风格、密度和效果

从 [预设表](styles.md) 的变量路径取稳定 ID。脚本只导出一种预设。保留 `.fs-app` 作为入口，按需添加 `data-density` 和 `data-effect`。把 `.fs-hero` 放在真正的展示区域，`.fs-display` 只用于少数大标题。生成的 CSS 不含图库数据、React 组件或行为。效果需要的目标类与降级见[局部效果](effects.md)。

```html
<main class="fs-app" data-density="comfortable" data-effect="mesh">
  <section class="fs-layout fs-hero" data-layout="saas">
    <article><h1 class="fs-display">与团队共享最新文件</h1></article>
    <figure class="fs-panel"><figcaption>最近一次交付记录</figcaption></figure>
  </section>
</main>
```

真实产品用自己的内容、组件、操作和成功条件替换结构示意。图库的并排预览将 A、B 分开作用域。项目同时载入两份带 `:root` 的导出 CSS 会相互覆盖，切换时只保留当前样式表。

## 持久化

首次建立项目规范时优先更新已有记录。没有记录时可按 [设计摘要](../assets/templates/DESIGN.md) 保存关键选择。只有用户明确要求添加项目指令时才参考[短入口](../assets/templates/AGENTS-snippet.md)，不要主动修改任何 AGENTS.md 或其他技能。纯咨询、临时原型、单控件修复不要额外写项目治理文件。用户明确指定自包含单文件时不附带额外工程。

保存确认过的截图和真实变量路径，区分用户指定与推荐，标注局部覆盖范围。应用只读取项目自身文件，不在运行时依赖全局技能目录。下次继续开发时遵循项目已采纳的版本。升级、迁移或改变全局主题需要对应任务范围。
