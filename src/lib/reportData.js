import { now } from "../utils/util";
/**
 * @description 获取页面事件数据
 * @param {Object} type 
 */
export const getClickOrExposureData = (data = {}) => {
    const {
        eventId, // 事件名称 exposure/click
        targetId = "",
        targetName = "",
        target_link_type = "",
        pageId = "",
        target_position = "",
        target_type = "",
        target_order = "",
        current_url = "",
        target_url = "",
        referrer_url = "",
        dataMap = {},
        eventMap = {}
    } = data;
    return {
        eventMap: {
            clientTime: now(),
            eventId,
            targetId,
            targetName,
            ...eventMap
        },
        dataMap: {
            target_link_type,
            pageId,
            target_position,
            target_type,
            target_order,
            current_url,
            target_url,
            referrer_url,
            ...dataMap
        }
    }
}

/**
 * @description 获取页面事件数据
 * @param {String} type
 */
export const getPageEventData = (data) => {
    const {
        pageId = "",
        pageName = "",
        pageType = "",
        dataLoad = "",
        report_scen = "",
        is_return = "",
        current_url = "",
        referrer_url = "",
        page_view_time = 0,
        dataMap = {},
        eventMap = {}
    } = data;
    return {
        eventMap: {
            clientTime: now(),
            eventId: "pageview",
            pageId,
            pageName,
            pageType,
            ...eventMap
        },
        dataMap: {
            dataLoad, // 数据加载状态
            report_scen,
            is_return,
            current_url,
            referrer_url,
            page_view_time,
            ...dataMap
        }
    };
}

/**
 * @description 获取页面进入事件参数
 */
export const getPageEnterData = (data) => {
    const { pageId = "", pageName = "", pageType = "", eventId = "", end_type = "" } = data;
    return {
        eventMap: {
            clientTime: now(),
            eventId,
            pageId,
            pageName,
            pageType
        },
        dataMap: {
            end_type
        }
    };
}

/**
 * @description 曝光节点数据
 * @param {Element} target
 */
export const getTargetExposeDatas = (target) => {
    if (!target) {
        return null;
    }
    const EXPOSE_KEY = "exposure-json"
    let datas = {};
    // 目标json值
    try {
        datas = JSON.parse(target.getAttribute(`${EXPOSE_KEY}`)) || {};
    } catch (error) {
        datas = {};
    }
    return datas;
}

/**
 * @description 获取页面进入事件参数
 */
 export const getErrorData = (data) => {
    const {
        eventMap = {},
        dataMap = {},
        errorType = "", 
        errorCode = "", 
        errorDesc = "", 
        error_class_1 = "",
        error_class_2 = "", 
        responseTime = "",
        interfaceParas = ""
    } = data;
    return {
        eventMap: {
            clientTime: now(),
            errorType,
            errorCode,
            errorDesc,
            ...eventMap
        },
        dataMap: {
            error_class_1,      
            error_class_2,
            responseTime,
            interfaceParas,
            ...dataMap
        }
    };
}