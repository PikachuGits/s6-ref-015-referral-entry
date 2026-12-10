"use strict";
/**
 * 应用入口。
 *
 * 说明：本单是纯前端页面，登录态由依赖工单 S3-MINI / S2-IAM 提供。
 * 这里不实现登录，只保留一个可空的会话占位，供入口页读取账号类型。
 * 规则页不读取该会话，因此未登录也能直接打开。
 */
Object.defineProperty(exports, "__esModule", { value: true });
App({
    globalData: {
        appName: '会员小程序',
        session: null,
    },
});
