# 视觉预设和组件

先看现有设计和用户给的参考。没有既定视觉时，在下列十六组选择一个主预设，有明显取舍才给第二个方向。前六套参考[压缩原型](../assets/screenshots/overview.jpg)。[新增十套](../assets/screenshots/new-styles.jpg)用同一盏台灯演示桌面构图，用文本整理演示手机工具。实际变量以各自 CSS 为准。为了可读性，少量按钮色比原型更深。名称表示风格方向，不要求照搬商标、产品文案或固定布局。

| 预设与变量 | 截图 | 建议场景与固定特征 | 正文、分区、标题 / 控件高度与基础圆角，px |
|---|---|---|---|
| [Apple](../assets/presets/apple/tokens.css) | [桌面](../assets/screenshots/apple-desktop.jpg) · [手机](../assets/screenshots/apple-mobile.jpg) | 默认浅色。媒体或一次性结果。雾蓝、系统蓝、大预览、轻阴影，重要动作圆润 | 15、17、24 / 44、12 |
| [Linear](../assets/presets/linear/tokens.css) | [桌面](../assets/screenshots/linear-desktop.jpg) · [手机](../assets/screenshots/linear-mobile.jpg) | 默认深色。高效切换与键盘工作。冷灰、蓝紫强调、细边界、紧凑操作 | 13、15、18 / 36、7 |
| [Notion](../assets/presets/notion/tokens.css) | [桌面](../assets/screenshots/notion-desktop.jpg) · [手机](../assets/screenshots/notion-mobile.jpg) | 默认浅色。阅读和记录。暖灰文字、文档流、属性行、弱化容器 | 14、16、24 / 34、5 |
| [Vercel](../assets/presets/vercel/tokens.css) | [桌面](../assets/screenshots/vercel-desktop.jpg) · [手机](../assets/screenshots/vercel-mobile.jpg) | 默认浅色。技术产品和精确参数。高对比黑白、清晰边界、数字和代码可等宽 | 14、16、24 / 36、6 |
| [Material](../assets/presets/material/tokens.css) | [桌面](../assets/screenshots/material-desktop.jpg) · [手机](../assets/screenshots/material-mobile.jpg) | 默认浅色。触控与明显分组。低饱和青绿表面、宽触控区域、圆润选择控件 | 15、18、24 / 48、16 |
| [专业桌面](../assets/presets/professional/tokens.css) | [桌面](../assets/screenshots/professional-desktop.jpg) · [手机](../assets/screenshots/professional-mobile.jpg) | 默认深色。持续操作作品。石墨底、细分隔、工具带、可收起的属性区 | 13、14、16 / 30、4 |
| [Stripe](../assets/presets/stripe/tokens.css) | [桌面](../assets/screenshots/stripe-desktop.jpg) · [手机](../assets/screenshots/stripe-mobile.jpg) | SaaS 介绍与产品演示。靛紫、斜切渐变、轻悬浮，渐变避开段落。密集表单优先企业商务 | 15、18、27 / 42、8 |
| [Fluent](../assets/presets/fluent/tokens.css) | [桌面](../assets/screenshots/fluent-desktop.jpg) · [手机](../assets/screenshots/fluent-mobile.jpg) | Windows 工具、设置和文件列表。Segoe UI、浅层材质、焦点下边线。关闭透明仍可读，不替换宿主原生窗口 | 14、17、24 / 34、5 |
| [企业商务](../assets/presets/enterprise/tokens.css) | [桌面](../assets/screenshots/enterprise-desktop.jpg) · [手机](../assets/screenshots/enterprise-mobile.jpg) | 跨行比较、权限审核与多字段业务。短行、表头底色、输入列对齐。单次任务慎用导航与工具条 | 14、16、21 / 32、4 |
| [杂志](../assets/presets/editorial/tokens.css) | [桌面](../assets/screenshots/editorial-desktop.jpg) · [手机](../assets/screenshots/editorial-mobile.jpg) | 摄影、人物、品牌长文。衬线标题、非对称图文、细线链接。连续表格收回正文字体 | 16、21、34 / 44、2 |
| [趣味](../assets/presets/playful/tokens.css) | [桌面](../assets/screenshots/playful-desktop.jpg) · [手机](../assets/screenshots/playful-mobile.jpg) | 学习、探索与成长。圆体、暖色底、实色按压反馈。错误和高风险操作保持直白 | 16、20、29 / 48、17 |
| [温暖自然](../assets/presets/warm/tokens.css) | [桌面](../assets/screenshots/warm-desktop.jpg) · [手机](../assets/screenshots/warm-mobile.jpg) | 生活、预约与手作品。陶土色、柔光与圆弧图框。金额和时间仍以清晰数字呈现 | 16、19、27 / 46、14 |
| [瑞士国际主义](../assets/presets/swiss/tokens.css) | [桌面](../assets/screenshots/swiss-desktop.jpg) · [手机](../assets/screenshots/swiss-mobile.jpg) | 活动、海报、作品索引。严谨栅格、粗标题、红色导向。只在短标题使用大写，移动端允许换行 | 15、20、34 / 40、1 |
| [新粗野主义](../assets/presets/brutalist/tokens.css) | [桌面](../assets/screenshots/brutalist-desktop.jpg) · [手机](../assets/screenshots/brutalist-mobile.jpg) | 潮流品牌和创意工具。粗描边、硬投影、高对比主操作。避免叠层和密集工具带 | 16、19、28 / 44、3 |
| [电影沉浸](../assets/presets/cinematic/tokens.css) | [桌面](../assets/screenshots/cinematic-desktop.jpg) · [手机](../assets/screenshots/cinematic-mobile.jpg) | 播放、摄影叙事和游戏介绍。默认深色、宽幅画面、暖金强调。暗部字幕单独核对，对话框保持实底 | 15、19、28 / 44、6 |
| [东方现代](../assets/presets/oriental/tokens.css) | [桌面](../assets/screenshots/oriental-desktop.jpg) · [手机](../assets/screenshots/oriental-mobile.jpg) | 中文文化、茶器、展览。宋体标题、墨绿正文、朱色小印、留白。长段落回到清晰正文，数字不加宽字距 | 16、20、30 / 44、3 |

选型时先说清用户的主要动作。风格名只用作对照，避免照搬样例文案和品牌。技术产品也能用温暖风，档案站也能用瑞士风。对比两套时固定内容、外观、设备宽度和密度，再看标题节奏、图文主次、控件层次是否合适。将界面临时去色，确认重要状态和方向仍可辨认。

## 固定与变化

- 颜色、排版、密度、结构、主题是独立决定。比如“喜欢 Linear 的紧凑，白天用”直接用 Linear 浅色。“Apple 配色加紧凑清单”只在清单范围覆盖 --fs-row。偏好变化记录范围和理由，勿覆盖未提及的选择。
- 同角色用同一组字号、字重、行高。常规页面用标题、分区、正文、说明四级。大字号只给真实展示页主张、文章标题等少量有理由的角色，在该页面范围集中定义。中西文用一条字体栈，长英文按钮允许扩展和换行。
- 间距依次用 4、8、12、16、24、32、48。用距离和对齐表达关系。独立实体、独立操作或需要真实边界时才分容器。不要卡片套卡片。高频路径永远有可见入口。主色留给关键动作、选中、焦点。警告、成功和错误同时给出文字或图标。
- 不在业务页面任意新造颜色、阴影、圆角、字号。品牌色覆盖必须同时验证主色与文字、悬浮、按下、焦点、选中状态。背景上的辅助文字也需要可读。图标用同一库，跟随文字色；纯图标按钮提供可访问名称。
- 动画只解释变化，保留减少动态效果偏好。不要为填空添加轮播、数值、装饰性网格、无效筛选、假引导或夸张动效。模板里的界面文字要换成业务真实语言。
- 预设提供两套颜色，产品最终只开放需要的选择。固定明暗模式并不要求出现切换器。
