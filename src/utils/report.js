import { REPORT_CLICK, REPORT_PAGE, REPORT_EXPOSURE, REPORT_HEART, REPORT_CUSTOMER, REPORT_ERROR } from "../contants";
import { isObject } from "../utils/util";
import Base64 from "../lib/base64";
import request from "./request";

const base64 = new Base64();

// 上报地址
const reportUriCfg = {
    test: "",
    prod: ""
};

// 上报类型
const reportUris = {
    [REPORT_CLICK]: "/click",
    [REPORT_PAGE]: "/page",
    [REPORT_EXPOSURE]: "/exposure",
    [REPORT_HEART]: "/heart",
    [REPORT_CUSTOMER]: "/customer",
    [REPORT_ERROR]: "/error",
};

/**
 * @description report
 * @param {String} type 
 * @param {Object} datas 
 * @param {Object} options 上报参数 -debug -isProd
 */
export default function (type, datas, appKey, options = {}) {
    const { debug = false, isProd = false, reportUrl: customReportUrl } = options;
    const reportUrl = customReportUrl ? customReportUrl : isProd ? reportUriCfg.prod : reportUriCfg.test;
    // 没有数据 || 没有type
    if (!datas || !type) {
        return;
    }
    // 如果是单条数据 则变为数组
    if (isObject(datas)) {
        datas = [datas];
    }
    // uri
    const uri = reportUris[type];
    const postUrl = reportUrl + uri;
    if (!uri) {
        return;
    }
    if (debug) {
        console.log(`[report ${uri.slice(1)}]:`, datas);
    }
    // ajax上报
    if (!debug || isProd) {
        // 曝光批量上报
        if (type === REPORT_EXPOSURE) {
            request(postUrl, "POST", {
                type: appKey,
                data: base64.encode(JSON.stringify(datas))
            });
        }
        // 其他事件单独上报
        else {
            datas.forEach(item => {
                request(postUrl, "POST", {
                    type: appKey,
                    data: base64.encode(JSON.stringify(item))
                });
            })
        }
    }
}