# workspace（初始，有意留缺陷）

- 服务端：`server/service.js`（Node 内置模块，零依赖）、`server/serve.js`、`server/seed.js`
- 前端：`client/Board.jsx`（React 18）、`client/main.jsx`、`client/index.html`
- 启动：
  ```bash
  node server/serve.js                       # :3200
  npm install && npm run dev                 # :5173，/api 代理到 :3200
  ```
- 复现：`node verifier/run.js`（题包根目录执行）应先不通过；
  应用参考解 `node reference/apply.js` 后再跑应 10/10。

本目录所有文件为原创，MIT 授权，AI 辅助生成并标注。
