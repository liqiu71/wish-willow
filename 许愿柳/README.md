# 许愿柳 / 裂枝许愿仪

流程：拆开纸盒 → 写愿望 → 勾选后果 → 写入木纹 → 长按红点 3 秒折断 → AI 返回副作用。

## 页面说明文案

已按“官方说明书”重写为更正式的提示：

- 仅限单次使用：每人最多一个愿望，愿望不可撤回或重复。
- 考虑长期影响：愿望不可逆，许愿前需仔细思考。
- 愿望限制：无法实现时间操控、复活、永生，或创造更多 One Wish Willow。
- 意外后果：TABI Cat Curiosities 不对愿望误解负责。
- 风险自负：使用者承担愿望结果带来的全部责任。
- 多次尝试：额外 One Wish Willow 不会改变或影响其他愿望。

保留提示：越短的愿望，越容易被误读；越贪心的愿望，越容易被听懂。

## API / 模型在哪里改

推荐改这里：

```powershell
outputs\许愿柳\start.ps1
```

当前配置：

```powershell
$env:WISH_API_BASE_URL="https://api.deepseek.com"
$env:WISH_API_KEY="你的 key"
$env:WISH_MODEL="deepseek-chat"
```

如果换平台，一般只需要改：

- `WISH_API_BASE_URL`：OpenAI 兼容接口 base url，DeepSeek 用 `https://api.deepseek.com`，不要写 `/chat/completions`
- `WISH_API_KEY`：API key
- `WISH_MODEL`：模型名

如果平台不是 OpenAI 兼容格式，再改：

```js
outputs\许愿柳\server.mjs
```

关键位置：`baseUrl`、`model`、`fetch(`${baseUrl}/chat/completions`)`、`messages`。

## 运行

改完 API 后必须重启服务：

```powershell
cd C:\Users\Administrator\Documents\Codex\2026-07-29\wo-x\outputs\许愿柳
.\start.ps1
```

打开：`http://localhost:4173`

如果仍然像固定回复，说明 `/api/wish-side-effect` 没成功，页面会在回复后显示接口错误原因。你这次的 `model_not_found` 是代理平台没有 `[0.03]米/gpt-5.5` 这个可用通道，所以已切回 DeepSeek 官方 `deepseek-chat`。

## 不想运行 PowerShell 脚本怎么办？

可以直接双击：

```text
outputs\许愿柳\start.bat
```

`start.bat` 不受 PowerShell 执行策略影响，会自动设置 API 环境变量、启动 Node 服务，并打开 `http://localhost:4173`。

## 为什么不能直接点开 index.html 连接 AI？

不建议也基本不安全。原因：

- 浏览器直开 `index.html` 时，`/api/wish-side-effect` 这个后端接口不存在，所以无法请求 AI。
- 如果把 API Key 写进前端 JS，任何打开网页的人都能看到并盗用你的 Key。
- 很多 AI 接口不允许浏览器直接跨域请求，会被 CORS 拦截。

所以正确结构是：浏览器页面 → 本地 Node 服务 `/api/wish-side-effect` → AI 接口。这样 Key 只留在本地服务端。

