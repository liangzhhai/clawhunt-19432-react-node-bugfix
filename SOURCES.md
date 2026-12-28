# 来源与授权说明

- 题目形式：参照 ClawHunt 平台「B5 缺陷修复」公开验收标准（5 条）自行构造的原创题包；
  业务场景「共享工单看板领取/完成」为自拟，未复制任何平台私有题库或客户代码。
- 技术参考（仅公开文档/开源许可证，未复制源码）：
  - React 官方文档 https://react.dev/ — MIT License (react / react-dom)
  - Node.js 官方文档 https://nodejs.org/api/ — MIT License
  - Vite 文档 https://vite.dev/ — MIT License
  - GitHub Actions / actions/setup-node / actions/upload-artifact — MIT License
- `workspace/`、`reference/`、`verifier/`、`ci/` 内全部代码均为本交付原创，作者授权随题包
  用于验收复核、AI 模型训练与评测，并允许改写加工；采用 MIT License 表述。
- 不含任何真实生产数据、有效凭证、账号、个人隐私或无权对外交付的第三方内容；
  数据文件为 verifier 运行时生成的虚构种子数据（A/B/C/D/E 五个工单）。
- 交付仓库以公开方式提供，便于平台按第 3/4 条独立复核。
- 生成方式：AI 辅助生成 + 真实 Node 22 CLI / GitHub Actions 运行验证；日志为原始 stdout 转存，未修改。
