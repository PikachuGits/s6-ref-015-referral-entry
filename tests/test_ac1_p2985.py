"""AC1：6 种状态各有一张截图。

对应工单验收标准第 1 条「6 种状态各有一张截图」。
截图由 e2e/capture.ts 通过微信开发者工具自动化生成，本测试只校验产物是否齐全可用。
"""

from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence"

# 状态 -> 截图文件名，与工单【交付物】列出的 6 种状态一一对应
REQUIRED_SHOTS = {
    "未登记": "01-unregistered.png",
    "会员已登记": "02-member-registered.png",
    "外部未核验": "03-external-unverified.png",
    "员工账号": "04-staff.png",
    "规则页": "05-rules.png",
    "重新同意弹窗": "06-reagree-dialog.png",
}

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


@pytest.mark.parametrize("state,filename", list(REQUIRED_SHOTS.items()))
def test_each_state_has_a_screenshot(state: str, filename: str) -> None:
    path = EVIDENCE / filename
    assert path.is_file(), f"{state} 缺少截图：{filename}"
    raw = path.read_bytes()
    assert raw[:8] == PNG_SIGNATURE, f"{filename} 不是有效 PNG"
    assert len(raw) > 10_000, f"{filename} 体积过小（{len(raw)} 字节），疑似空白截图"


def test_six_states_are_distinct_files() -> None:
    names = list(REQUIRED_SHOTS.values())
    assert len(names) == 6
    assert len(set(names)) == 6
    for name in names:
        assert (EVIDENCE / name).is_file(), f"缺少 {name}"
