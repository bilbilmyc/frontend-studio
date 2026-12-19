# 44 种可复用页面模式

先选所在产品的视觉与布局，再复用局部交互。单屏只展示当前任务的必要内容。下表每行给一个验收重点，打开离线图库的「页面」可以操作模拟示例。真实认证、付款、权限、消息和安装须接入实际服务再验收。

## 账号认证

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [账号登录](https://bilbilmyc.github.io/frontend-studio/?scene=page-login) | 邮箱和密码 | 失败保留账号，清除密码并聚焦错误 |
| [注册账号](https://bilbilmyc.github.io/frontend-studio/?scene=page-signup) | 设置昵称与密码 | 条款主动勾选，密码规则先于提交显示 |
| [找回密码](https://bilbilmyc.github.io/frontend-studio/?scene=page-reset) | 发送重置链接 | 不暴露账号是否存在，保留返回入口 |
| [验证码](https://bilbilmyc.github.io/frontend-studio/?scene=page-code) | 输入六位数字 | 允许整段粘贴，倒计时后才允许重发 |
| [第三方登录](https://bilbilmyc.github.io/frontend-studio/?scene=page-oauth) | 仅请求基本资料 | 列明所需权限，取消回到原登录页 |

## 用户中心

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [个人资料](https://bilbilmyc.github.io/frontend-studio/?scene=page-profile) | 修改公开信息 | 区分公开信息与私有联系方式，取消还原 |
| [账号安全](https://bilbilmyc.github.io/frontend-studio/?scene=page-security) | 检查验证方式 | 关闭验证前说明影响并核实身份 |
| [设备管理](https://bilbilmyc.github.io/frontend-studio/?scene=page-devices) | 查看登录设备 | 标注本机，退出其他设备前确认对象 |
| [登录记录](https://bilbilmyc.github.io/frontend-studio/?scene=page-sessions) | 最近的登录活动 | 时间和设备可查，异常会话能转到处置 |

## 系统设置

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [通用设置](https://bilbilmyc.github.io/frontend-studio/?scene=page-general) | 启动和退出行为 | 即时生效和需要重启的选项分开 |
| [外观设置](https://bilbilmyc.github.io/frontend-studio/?scene=page-appearance) | 试用外观方案 | 跟随系统与手动选择分开，退出预览能还原 |
| [快捷键](https://bilbilmyc.github.io/frontend-studio/?scene=page-shortcuts) | 查找命令和组合键 | 检测冲突并提供恢复默认 |
| [连接配置](https://bilbilmyc.github.io/frontend-studio/?scene=page-connections) | 配置服务地址 | 密钥遮蔽，测试连接失败保留地址 |

## 商业付费

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [套餐比较](https://bilbilmyc.github.io/frontend-studio/?scene=page-pricing) | 按需选择容量 | 所有方案同一周期，标明超额处理 |
| [订阅管理](https://bilbilmyc.github.io/frontend-studio/?scene=page-subscription) | 本期结束时更新 | 列出变更时间和权益，允许撤销待生效变更 |
| [支付确认](https://bilbilmyc.github.io/frontend-studio/?scene=page-checkout) | 核对订单明细 | 展示应付金额和渠道，未知结果先查订单 |
| [账单明细](https://bilbilmyc.github.io/frontend-studio/?scene=page-invoices) | 按月份核对金额 | 标明币种和账单周期，提供可重试的下载 |
| [用量与配额](https://bilbilmyc.github.io/frontend-studio/?scene=page-usage) | 查看已使用的容量 | 原始单位计算，展示分项和上限，超限不隐藏 |

## 搜索

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [全局搜索](https://bilbilmyc.github.io/frontend-studio/?scene=page-search) | 查找全部资源 | 键盘移动和回车选择，Esc 收起，保留来源 |
| [搜索结果](https://bilbilmyc.github.io/frontend-studio/?scene=page-results) | 搜索项目文件 | 保留关键词和结果数，返回恢复位置 |
| [高级筛选](https://bilbilmyc.github.io/frontend-studio/?scene=page-filters) | 组合类型与条件 | 显示已用条件，可独立移除，清空后恢复全集 |
| [命令面板](https://bilbilmyc.github.io/frontend-studio/?scene=page-commands) | 输入动作名称 | 显示快捷键，禁用项说明前提，关闭回焦 |

## 文件管理

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [上传文件](https://bilbilmyc.github.io/frontend-studio/?scene=page-upload) | 本地选择演示 | 逐项校验文件，可取消，失败项单独重试 |
| [下载文件](https://bilbilmyc.github.io/frontend-studio/?scene=page-download) | 保存示例文件 | 展示文件名与大小，下载失败保留入口 |
| [传输队列](https://bilbilmyc.github.io/frontend-studio/?scene=page-transfers) | 逐项检查传输状态 | 区分等待和失败，只重试失败项 |
| [回收站](https://bilbilmyc.github.io/frontend-studio/?scene=page-trash) | 保留 30 天 | 还原时提示目标目录，重名保留副本 |
| [文件分享](https://bilbilmyc.github.io/frontend-studio/?scene=page-share) | 设置访问时限 | 展示访问范围与到期时间，可撤销旧链接 |

## 消息通知

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [通知中心](https://bilbilmyc.github.io/frontend-studio/?scene=page-notifications) | 查看工作区消息 | 按时间分组，已读状态与业务完成状态分开 |
| [站内消息](https://bilbilmyc.github.io/frontend-studio/?scene=page-inbox) | 打开会话与回复 | 未发送的草稿按会话保留 |
| [未读管理](https://bilbilmyc.github.io/frontend-studio/?scene=page-unread) | 仅查看未读消息 | 全部已读写明作用范围，提供撤销 |
| [通知偏好](https://bilbilmyc.github.io/frontend-studio/?scene=page-alerts) | 选择通知渠道 | 按渠道保存，系统权限被拒时提供说明 |

## 新手引导

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [首次使用](https://bilbilmyc.github.io/frontend-studio/?scene=page-welcome) | 从示例或空白开始 | 可跳过教程，空状态直接给创建入口 |
| [初始化配置](https://bilbilmyc.github.io/frontend-studio/?scene=page-setup) | 先选工作区 | 返回上一步仍保留输入，缺失项可定位 |
| [功能引导](https://bilbilmyc.github.io/frontend-studio/?scene=page-tour) | 了解主要操作 | 显示当前位置，允许中断和从帮助重开 |
| [导入已有项目](https://bilbilmyc.github.io/frontend-studio/?scene=page-import) | 检查本地文件 | 提交前显示清单，异常文件可单独移除 |

## 异常页面

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [404 页面不存在](https://bilbilmyc.github.io/frontend-studio/?scene=page-missing) | 链接可能已失效 | 提供上级目录或搜索，保留原地址 |
| [403 无权访问](https://bilbilmyc.github.io/frontend-studio/?scene=page-denied) | 当前身份无访问权限 | 提供申请权限或切换账号，不泄露内容 |
| [500 服务异常](https://bilbilmyc.github.io/frontend-studio/?scene=page-server) | 请求未完成 | 提供追踪编号与重试，保留未提交草稿 |
| [网络异常](https://bilbilmyc.github.io/frontend-studio/?scene=page-offline) | 本地草稿已保留 | 展示缓存时间，恢复连接前不重放写入 |
| [系统维护](https://bilbilmyc.github.io/frontend-studio/?scene=page-maintenance) | 暂时只读 | 提供最近检查时间与状态入口 |

## 版本更新

| 页面与示例 | 当前任务 | 验收重点 |
|---|---|---|
| [更新提醒](https://bilbilmyc.github.io/frontend-studio/?scene=page-update) | 从 1.4 升级到 2.0 | 列出新版本与影响，允许稍后提醒 |
| [更新日志](https://bilbilmyc.github.io/frontend-studio/?scene=page-changelog) | 本次变化 | 可查旧版本，列出兼容性和迁移要求 |
| [下载进度](https://bilbilmyc.github.io/frontend-studio/?scene=page-progress) | 准备更新包 | 标明总量，支持暂停、恢复与失败重试 |
| [重启安装](https://bilbilmyc.github.io/frontend-studio/?scene=page-restart) | 先保存工作 | 阻止未保存任务丢失，允许延后重启 |
