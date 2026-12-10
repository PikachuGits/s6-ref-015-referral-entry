"""AC3：规则页在未登录状态下可以打开，并显示「归属以首次报备为准」（截图）。

对应工单验收标准第 3 条。分三层校验：
1) 规则页不读取登录态（源码不引用 session / token / login）；
2) 规则数据接口不接收会话参数，直接调用即可返回固定文案；
3) 未登录打开规则页的截图存在。
"""

import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RULES_TS = ROOT / "miniprogram" / "pages" / "referral" / "rules.ts"
RULES_WXML = ROOT / "miniprogram" / "pages" / "referral" / "rules.wxml"
MOCK_JS = ROOT / "miniprogram" / "mock" / "referral.js"
SHOT = ROOT / "evidence" / "05-rules.png"

PINNED = "归属以首次报备为准"


def test_rules_page_has_no_login_dependency() -> None:
    source = RULES_TS.read_text(encoding="utf-8")
    # 去掉注释后再检查，避免注释里的说明文字造成误判
    body = re.sub(r"/\*.*?\*/", "", source, flags=re.S)
    body = re.sub(r"//.*", "", body)
    for token in ("session", "token", "login", "isLogin", "auth"):
        assert token not in body, f"规则页不应依赖登录态，但出现 {token}"


def test_rules_page_renders_pinned_notice() -> None:
    wxml = RULES_WXML.read_text(encoding="utf-8")
    assert "{{pinnedNotice}}" in wxml
    assert "pinned-bar" in wxml


def test_rule_api_returns_pinned_notice_without_session() -> None:
    assert MOCK_JS.is_file(), "缺少编译产物 miniprogram/mock/referral.js，请先 npm run build"
    script = """
const mock = require('./miniprogram/mock/referral.js');
mock.getRulePage().then((result) => {
  process.stdout.write(JSON.stringify({
    notice: result.data.pinned_notice,
    active: result.data.active.version,
    scheduled: result.data.scheduled.length,
    history: result.data.history.length
  }));
});
"""
    completed = subprocess.run(
        ["node", "-e", script],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    assert completed.returncode == 0, f"node 执行失败：{completed.stderr}"
    payload = json.loads(completed.stdout)
    assert payload["notice"] == PINNED
    assert payload["active"] == "v2026.3"
    assert payload["scheduled"] == 1
    assert payload["history"] == 2


def test_unauthenticated_rules_screenshot_exists() -> None:
    assert SHOT.is_file(), "缺少未登录打开规则页的截图 evidence/05-rules.png"
    assert SHOT.stat().st_size > 10_000
