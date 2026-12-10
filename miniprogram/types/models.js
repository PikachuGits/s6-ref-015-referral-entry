"use strict";
/**
 * 接口数据契约。
 *
 * 字段命名遵循工单【统一技术约定】：业务表统一含
 * id(UUID)、org_id、site_id、created_at、created_by、updated_at、deleted_at（软删除）。
 * 金额一律以「分」存整数，字段名以 _cents 结尾；比例用万分比 _bp 表示，避免浮点误差。
 */
Object.defineProperty(exports, "__esModule", { value: true });
