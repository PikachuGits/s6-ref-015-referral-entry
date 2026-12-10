# 最终验收报告 — ClawHunt #2985 S6-REF-015

记录时间：2026-12-10（本地任务仓库）

## 验收结果

- `npm run sync:tdesign`：成功。
- `npm run build`：通过。
- `npm run typecheck`：通过。
- `npm test`：20 passed，0 failed。
- `/Users/dongzhuo/Desktop/自建应用/ClawHunt/scripts/task-test.sh 2985 -q`：16 passed，0 failed。
- `WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e`：通过，日志末尾为 `ALL ASSERTIONS PASSED`。覆盖按钮禁用/启用行为、三个入口、外部未核验提示、员工拦截、规则页未登录固定文案、重新同意弹窗、外部个人表单校验及提交后脱敏。
- 生成 8 张微信开发者工具模拟器 PNG（320×693），其中 AC 要求的六张为：
  - `evidence/01-unregistered.png`
  - `evidence/02-member-registered.png`
  - `evidence/03-external-unverified.png`
  - `evidence/04-staff.png`
  - `evidence/05-rules.png`
  - `evidence/06-reagree-dialog.png`
- 补充两张：`evidence/07-external-form.png`、`evidence/08-external-masked.png`。

截图均由开发者工具模拟器自动化获取，并已目视核对场景与主要文案。未执行真机验收；真实后端接口尚未接入，按工单使用 mock 数据。

## 结论与交付边界

本单代码、README、截图证据和本地验收测试均已完成。此前的截图接口超时、服务端口和占位 AppID 问题，已在开发者工具更新并使用用户提供的有效开发 AppID 后解决。

交付目录：`tasks/2985-S6-REF-015/`。当前尚无 GitHub remote/commit，未推送代码，也未提交 ClawHunt 平台。依据工作区交付规范，平台提交需用户先复测通过并明确允许；提交后还需核对平台 `delivery_check`。
