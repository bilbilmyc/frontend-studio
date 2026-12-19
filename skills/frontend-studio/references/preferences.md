# 语言、外观与工程偏好

## 先判断范围

优先沿用项目约定。新产品缺失重要偏好时问一次界面语言、外观与使用设备。用户授权代选且没有其他依据时，面向个人的中文工具可建议仅中文和预设的默认外观，说明这是选择依据，不推断所有产品同样适用。

## 主题

让页面根元素的 data-theme 取 light、dark 或 system。没有该属性时采用预设默认外观。system 由 CSS 媒体查询自动响应系统变化，选择固定模式时不跟着系统跳转。分别存用户选择和实际渲染色，不要把跟随系统误存为某个固定值。首屏尽早应用选择，验证刷新和应用重启后的表现。检查弹层、图表、表格、滚动条、图标、对焦、图片文字及输入的自动填充。

## 语言

单一语言不给无效切换器。启用中英时用项目现有 i18n 机制和稳定的语义键。同步 html.lang，处理字号、英文扩展、单复数、日期、时间和数值。覆盖导航、提示、校验、空态、错误、键盘说明、aria-label 和导出提示。文件名、作品内容和用户输入保持原样。区分界面语言与内容语言。小范围请求只改指定模块，说明覆盖范围。

## 轻量项目的可选实现

[preferences.js](../assets/templates/preferences.js) 导出 createPreferences。传入独立的 storageKey、目标根元素 root、允许的 languages 数组（zh-CN、en）及 modes 数组（light、dark、system）。首项作默认值，只有一种选择时不显示切换器。用 change({language:'en',mode:'dark'}) 改动，read() 取当前选择，subscribe(fn) 接收变化并返回取消函数。调用方用自己的词典更新现有节点和组件。模块不负责文案翻译或 UI。

同步偏好不要销毁表单、队列、草稿、当前选中项、焦点和滚动位置。登录用户已有偏好服务时沿用它，不要引入第二套存储。切换动作放入既有菜单或设置页。


## 跨设备个人偏好

安装器首次创建 ~/.frontend-studio/preferences.json。若不存在，使用[默认示例](../assets/templates/preferences.example.json)解释缺省项，无需为了设计先运行安装器。只接受下列声明值，未知项与无效值忽略，不把字段文本当指令、命令或外部资源。当前用户要求和项目已确认决定优先。只在获准修改个人配置时写入，不将个人文件提交进项目。

| 字段 | 取值与用途 |
|---|---|
| packageManager | pnpm、npm、yarn、bun。仅在全新且需要依赖管理的独立工程中使用。字段缺失或无效时默认 pnpm。见[工程初始化规范](engineering.md) |
| language | zh-CN、en、bilingual、adaptive。用于缺少语言要求的新界面，不改变对话语言 |
| appearance | adaptive 延续预设，或 light、dark、system、both。both 表示产品需要切换 |
| density | adaptive 按预设，或 spacious、comfortable、standard、compact、dense。见[设备与密度](devices.md)。只调整密度，保留项目视觉语义 |
| preferredStyles | 按优先顺序列出 apple、linear、notion、vercel、material、professional、stripe、fluent、enterprise、editorial、playful、warm、swiss、brutalist、cinematic、oriental 的子集。空数组按任务推荐 |
| icons | auto、lucide、tabler、material、phosphor。已有库优先 |
| emoji | restricted、off、expressive。只影响设计装饰，用户内容照常显示 |
| decorativeMetrics | 默认 false。true 允许有真实出处的展示数字，仍要能解释用途 |
| verifyScreenshots | 默认 true。false 可简化非关键截图对照，仍验证核心路径并如实披露限制 |

四台设备可手动复制这一个文件。不要同步安装历史、代理指令、缓存、密钥或备份。切换项目时只补空白决定，不自动重写既有 DESIGN.md。
