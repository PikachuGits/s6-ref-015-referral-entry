"""AC2：未勾选同意规则时开通按钮不可点（单元测试）。

对应工单验收标准第 2 条。分两层校验：
1) 逻辑层：直接运行仓库里的 TypeScript 编译产物，断言开通闸门；
2) 渲染层：断言页面把闸门绑到了 t-button 的 disabled 属性上。
"""

import json
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
INDEX_WXML = ROOT / "miniprogram" / "pages" / "referral" / "index.wxml"
LOGIC_JS = ROOT / "miniprogram" / "utils" / "referral-logic.js"


def run_node(script: str) -> dict:
    """在任务目录内执行 node，返回 JSON 结果。"""
    completed = subprocess.run(
        ["node", "-e", script],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    assert completed.returncode == 0, f"node 执行失败：{completed.stderr}"
    return json.loads(completed.stdout)


@pytest.fixture(scope="module")
def gate() -> dict:
    assert LOGIC_JS.is_file(), "缺少编译产物 miniprogram/utils/referral-logic.js，请先 npm run build"
    script = """
const logic = require('./miniprogram/utils/referral-logic.js');
process.stdout.write(JSON.stringify({
  memberUnchecked: logic.activateDisabled({ accountType: 'member', agreed: false }),
  memberChecked: logic.activateDisabled({ accountType: 'member', agreed: true }),
  externalUnchecked: logic.activateDisabled({ accountType: 'external', agreed: false, formValid: true }),
  externalChecked: logic.activateDisabled({ accountType: 'external', agreed: true, formValid: true }),
  staffChecked: logic.activateDisabled({ accountType: 'staff', agreed: true, formValid: true })
}));
"""
    return run_node(script)


def test_activate_disabled_when_agreement_unchecked(gate: dict) -> None:
    """未勾选同意规则时，开通按钮必须是禁用态。"""
    assert gate["memberUnchecked"] is True


def test_activate_enabled_after_agreement(gate: dict) -> None:
    """勾选同意后按钮可点，排除「永远禁用」的假通过。"""
    assert gate["memberChecked"] is False


def test_external_requires_agreement(gate: dict) -> None:
    assert gate["externalUnchecked"] is True
    assert gate["externalChecked"] is False


def test_staff_never_can_activate(gate: dict) -> None:
    assert gate["staffChecked"] is True


def test_button_binds_disabled_to_gate() -> None:
    """渲染层：开通按钮的 disabled 必须绑定到闸门，而不是写死。"""
    wxml = INDEX_WXML.read_text(encoding="utf-8")
    assert 'id="activate-btn"' in wxml
    assert 'disabled="{{activateDisabled}}"' in wxml
