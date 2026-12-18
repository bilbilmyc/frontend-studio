# 视觉预设和组件

先看现有设计和用户给的参考。没有既定视觉时，在下列六组选择一个主预设，有明显取舍才给第二个方向。可查看[六版总览](../assets/screenshots/overview.jpg)。下表里的桌面和手机截图来自用户认可的图片压缩原型，记录构图和细节。实际变量以各自 CSS 为准。为了可读性，少量按钮色比原型更深。名称表示风格方向，不要求照搬商标、产品文案或固定布局。

| 预设与变量 | 截图 | 建议场景与固定特征 | 正文、分区、标题 / 控件高度与基础圆角，px |
|---|---|---|---|
| [Apple](../assets/presets/apple/tokens.css) | [桌面](../assets/screenshots/apple-desktop.jpg) · [手机](../assets/screenshots/apple-mobile.jpg) | 默认浅色。媒体或一次性结果。雾蓝、系统蓝、大预览、轻阴影，重要动作圆润 | 15、17、24 / 44、12 |
| [Linear](../assets/presets/linear/tokens.css) | [桌面](../assets/screenshots/linear-desktop.jpg) · [手机](../assets/screenshots/linear-mobile.jpg) | 默认深色。高效切换与键盘工作。冷灰、蓝紫强调、细边界、紧凑操作 | 13、15、18 / 36、7 |
| [Notion](../assets/presets/notion/tokens.css) | [桌面](../assets/screenshots/notion-desktop.jpg) · [手机](../assets/screenshots/notion-mobile.jpg) | 默认浅色。阅读和记录。暖灰文字、文档流、属性行、弱化容器 | 14、16、24 / 34、5 |
| [Vercel](../assets/presets/vercel/tokens.css) | [桌面](../assets/screenshots/vercel-desktop.jpg) · [手机](../assets/screenshots/vercel-mobile.jpg) | 默认浅色。技术产品和精确参数。高对比黑白、清晰边界、数字和代码可等宽 | 14、16、24 / 36、6 |
| [Material](../assets/presets/material/tokens.css) | [桌面](../assets/screenshots/material-desktop.jpg) · [手机](../assets/screenshots/material-mobile.jpg) | 默认浅色。触控与明显分组。低饱和青绿表面、宽触控区域、圆润选择控件 | 15、18、24 / 48、16 |
| [专业桌面](../assets/presets/professional/tokens.css) | [桌面](../assets/screenshots/professional-desktop.jpg) · [手机](../assets/screenshots/professional-mobile.jpg) | 默认深色。持续操作作品。石墨底、细分隔、工具带、可收起的属性区 | 13、14、16 / 30、4 |

## 固定与变化

- 颜色、排版、密度、结构、主题是独立决定。比如“喜欢 Linear 的紧凑，白天用”直接用 Linear 浅色。“Apple 配色加紧凑清单”只在清单范围覆盖 --fs-row。偏好变化记录范围和理由，勿覆盖未提及的选择。
- 同角色用同一组字号、字重、行高。常规页面用标题、分区、正文、说明四级。大字号只给真实展示页主张、文章标题等少量有理由的角色，在该页面范围集中定义。中西文用一条字体栈，长英文按钮允许扩展和换行。
- 间距依次用 4、8、12、16、24、32、48。用距离和对齐表达关系。独立实体、独立操作或需要真实边界时才分容器。不要卡片套卡片。高频路径永远有可见入口。主色留给关键动作、选中、焦点。警告、成功和错误同时给出文字或图标。
- 不在业务页面任意新造颜色、阴影、圆角、字号。品牌色覆盖必须同时验证主色与文字、悬浮、按下、焦点、选中状态。背景上的辅助文字也需要可读。图标用同一库，跟随文字色；纯图标按钮提供可访问名称。
- 动画只解释变化，保留减少动态效果偏好。不要为填空添加轮播、数值、装饰性网格、无效筛选、假引导或夸张动效。模板里的界面文字要换成业务真实语言。
- 预设提供两套颜色，产品最终只开放需要的选择。固定明暗模式并不要求出现切换器。
