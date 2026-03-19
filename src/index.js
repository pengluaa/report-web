import Exposure from "./lib/exposure";
import {
    generateUUID,
    now,
    deepCopy,
    isObject,
    isArray
} from "./utils/util";
import {
    getParentNode
} from "./utils/element";
import {
    getClickOrExposureData,
    getPageEventData,
    getPageEnterData,
    getTargetExposeDatas,
    getErrorData
} from "./lib/reportData";

import reportData from "./utils/report";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import {
    ON_START,
    ON_SHOW,
    ON_END,
    EVENT_CLICK,
    EVENT_EXPOSURE,
    PAGE_START,
    PAGE_SHOW,
    PAGE_END,
    THROTTLE_TIMEOUT,
    REPORT_CLICK,
    REPORT_CUSTOMER,
    REPORT_PAGE,
    REPORT_EXPOSURE,
    DATA_LOAD_STATE
} from "./contants"
import * as Contants from "./contants";

let deviceId = "";

const historyStateDispach = function (type) {
    var stateFn = history[type];
    return function () {
        var fn = stateFn.apply(this, arguments);
        var e = new Event(type);
        e.arguments = arguments;
        window.dispatchEvent(e);
        return fn;
    }
}

// history
history.pushState = historyStateDispach("pushState");
history.replaceState = historyStateDispach("replaceState");

/**
 * @description 获取设备id
 * @returns Promise
 */
function getDeviceId() {
    return new Promise(resolve => {
        // 获取设备id
        FingerprintJS.load()
            .then(fp => fp.get())
            .then(res => {
                resolve(res.visitorId);
            })
    })
}
class BazReport {
    constructor(options = {}) {
        const {
            appKey = "", silent, exposeTime, exposeArea, exposeProp, exposeClick, shouldDeviceId, reportUrl = ""
        } = options;
        // base
        this.appKey = appKey; // app key
        this.commonInfo = {}; // 基础信息
        this.randomId = generateUUID(); // random id
        this.ver = "1.1.0"; // sdk ver
        this.env = options.env || "dev"; // env
        this.mode = options.mode || Contants.HASH; // mode
        this.isProd = this.env === "product"; // is prod
        this.debug = options.debug || false; // debug mode
        this.silent = silent === true; // 是否沉默模式（沉默模式不会自动上报页面事件）
        this.exposeTime = exposeTime >= 0 ? exposeTime : 500; // expose time
        this.exposeArea = exposeArea >= 0 ? exposeArea : 50; // expose area
        this.exposeClick = exposeClick === void 0 ? true : !!exposeClick; // expose click
        this.exposeProp = exposeProp || "exposure-qing";
        this.shouldDeviceId = shouldDeviceId !== false; // 是否需要获取设备id
        this.reportUrl = reportUrl; // 上报地址
        this.transformData = options.transformData || []; // 转换数据方法
        // exposure
        this.targets = [];
        this.exposureList = [];
        this.exposureQueue = [];
        // page
        this.fromPageEventData = {}; // 来源页面页面数据
        this.pageEventData = {}; // 页面数据
        this.pageStartTime = 0;
        // callback
        this.callBackMaps = new Map();
        // listener
        this.listenerMaps = new Map();
        // is_return 
        this.isReturn = 0;
        this.reportScen = Contants.ENTER_SCENE;
        // referre url
        this.referrerUrl = document.referrer || "";
        // current referrerUrl
        this.currentUrl = document.URL;
        // isFirst page 上报_enter
        this.isFirstPage = true;
        // setCommonInfo
        this.setCommonInfo();
        /** listen */
        // history push
        window.addEventListener("pushState", () => {
            this.isReturn = 0;
            this.handlePageChange();
        });
        // history replace
        window.addEventListener("replaceState", () => {
            this.isReturn = 0;
            this.handlePageChange();
        });
        // history pop
        window.addEventListener("popstate", () => {
            // hash模式前进后退都会监听到，所以不设置isReturn
            if (this.mode === Contants.HISTORY) {
                this.isReturn = 1;
            }
            this.handlePageChange();
        });
        if (this.mode === Contants.HASH) {
            // hashchange
            window.addEventListener("hashchange", () => {
                this.handlePageChange();
            });
        }
        window.addEventListener("unload", () => {
            this.handlePageChange();
            this.leave("close");
        });
        // visibilitychange
        document.addEventListener("visibilitychange", () => {
            const isVisible = document.visibilityState === "visible";
            // visible
            if (isVisible) {
                this.reportScen = Contants.LEAVE_SCENE;
                this.enter();
                this.pageStart(this.pageEventData);
            } else {
                this.leave();
                this.pageEnd(this.pageEventData.pageId);
            }
        })
    }

    /**
     * @description click上报
     * @param {Object} data 
     */
    click(data = {}) {
        data.eventId = EVENT_CLICK;
        // seat id
        this.tempSeatId = data.targetId || "";
        data = getClickOrExposureData(data);
        this.setClickOrExposeDataMap(data);
        this.report(REPORT_CLICK, data);
    }

    /**
     * @description 曝光点击处理
     * @param {Object} data 
     */
    handleExposure(eventName, target, visible, time) {
        try {
            let data = getTargetExposeDatas(target);
            if (eventName === EVENT_EXPOSURE) {
                data.visible = visible;
                data.time = time;
            }
            // 数据处理
            data = this.handleIntercept(eventName, data);
            if (!data) {
                return;
            }
            // expose report
            this.reportExposure(data, eventName);
        } catch (error) {
            console.error(error)
        }
    }

    /**
     * @description 上报曝光数据 
     * 处理曝光数据上报 由于数据较多 所以采用批量上报
     * 逻辑为延迟节流时间内有多少上报
     * @param {Object} data
     */
    reportExposure(data, eventName) {
        if (!eventName) {
            return;
        }

        if (eventName === EVENT_CLICK) {
            // seat id
            this.tempSeatId = data.targetId || "";
        }
        // event id
        data.eventId = eventName === EVENT_EXPOSURE ? "exposure" : "click";
        this.exposureQueue.push(data);
        this.reportExposure._timer && clearTimeout(this.reportExposure._timer);
        this.reportExposure._timer = setTimeout(() => {
            // deep copy
            const reportQueue = deepCopy(this.exposureQueue);
            this.exposureQueue.length = 0;
            const reportTypes = {
                [EVENT_CLICK]: REPORT_CLICK,
                [EVENT_EXPOSURE]: REPORT_EXPOSURE
            };
            const mapData = reportQueue.map(item => {
                const data = getClickOrExposureData(item);
                this.setClickOrExposeDataMap(data);
                return data;
            });
            this.report(reportTypes[eventName], mapData);
        }, THROTTLE_TIMEOUT);
    }

    /**
     * @description 设置点击或曝光datamap
     * @param {Object} data 
     */
    setClickOrExposeDataMap(data) {
        const {
            dataMap = {}
        } = data;
        let currentUrl = dataMap.current_url;
        let referrerUrl = dataMap.referrer_url;
        if (!this.silent) {
            currentUrl = currentUrl || this.currentUrl;
            referrerUrl = referrerUrl || this.referrerUrl;
        }
        dataMap.current_url = currentUrl;
        dataMap.referrer_url = referrerUrl;
    }

    /**
     * @description 设置页面datamap
     * @param {Object} data 
     * @param {String} type 
     */
    setPageDataMap(data, type) {
        const {
            dataMap = {}
        } = data;
        let isReturn = dataMap.is_return;
        let currentUrl = dataMap.current_url;
        let referrerUrl = dataMap.referrer_url;
        dataMap.dataLoad = DATA_LOAD_STATE[type] || "";
        if (type !== PAGE_START) {
            dataMap.page_view_time = now() - this.pageStartTime;
        }
        dataMap.report_scen = dataMap.report_scen || this.reportScen;
        if (!this.silent) {
            isReturn = isReturn || this.isReturn;
            currentUrl = currentUrl || this.currentUrl;
            referrerUrl = referrerUrl || this.referrerUrl;
        }
        dataMap.is_return = isReturn;
        dataMap.current_url = currentUrl;
        dataMap.referrer_url = referrerUrl;
    }

    /**
     * @description 处理外部数据拦截
     * @param {String} type 
     * @param {Object} data 
     */
    handleIntercept(fnName, data) {
        const cb = this.callBackMaps.get(fnName);
        if (!data.dataMap) {
            data.dataMap = {};
        }
        // 如果监听曝光
        if (cb) {
            const cbData = cb(data);
            /** 如果返回false 则不进行下一步操作 */
            if (cbData === false) {
                return false;
            }
            if (isObject(cbData)) {
                data = cbData;
            }
        }
        return data;
    }

    /**
     * @description pageStart
     * @param {Object} data 
     */
    pageStart(data = {}) {
        const {
            pageId = ""
        } = data;
        if (!pageId) {
            // throw new Error("The pageId cannot null");
            return;
        }
        this.pageShow._lock = false;
        this.pageEnd._lock = false;
        // visible
        for (const expose of this.exposureList) {
            expose.handleVisible(true);
        }
        // 设置开始时间
        this.pageStartTime = now();
        // 如果当前页面和来源页面pageId相同，则fromPageEventData为空（A->B，B返回A，B页面未定义页面事件，则此时A页面来源pageId还是A页面，故报空）
        if (data.pageId === this.fromPageEventData.pageId) {
            this.fromPageEventData = {};
        }
        // page data
        data = this.handleIntercept(PAGE_START, data);
        if (!data) {
            return;
        }
        // pageEventData
        this.pageEventData = data;
        data = getPageEventData(data);
        this.setPageDataMap(data, PAGE_START);
        this.report(REPORT_PAGE, data);
        // 销毁之前曝光
        this.destroyExposure();
        this.updateExposure();
        if (this.isFirstPage) {
            this.enter();
            this.isFirstPage = false;
        }
    }
    /**
     * @description pageShow
     * @param {Object} data 
     */
    pageShow(data = {}) {
        if (this.pageShow._lock) {
            return;
        }
        this.pageShow._lock = true;
        const {
            pageId = ""
        } = data;
        if (!pageId) {
            // throw new Error("The pageId cannot null");
            return;
        }
        if (pageId !== this.pageEventData.pageId) {
            return;
        }
        // page data
        data = this.handleIntercept(PAGE_SHOW, data);
        if (!data) {
            return;
        }
        // pageEventData
        this.pageEventData = data;
        data = getPageEventData(data);
        this.setPageDataMap(data, PAGE_SHOW);
        this.report(REPORT_PAGE, data);
        setTimeout(() => {
            this.updateExposure();
        }, THROTTLE_TIMEOUT);
    }
    /**
     * @description pageShow
     * @param {String} pageId 
     */
    pageEnd(pageId) {
        if (!pageId || this.pageEnd._lock) {
            // throw new Error("The pageId cannot null");
            return;
        }
        // pageEnd pageId不相同
        if (pageId !== this.pageEventData.pageId) {
            return;
        }
        this.pageEnd._lock = true;
        // visible
        for (const expose of this.exposureList) {
            expose.handleVisible(false);
        }
        // page data
        let data = this.handleIntercept(PAGE_END, this.pageEventData);
        if (!data) {
            return;
        }
        // pageEventData
        data = getPageEventData(data);
        this.setPageDataMap(data, PAGE_END);
        this.report(REPORT_PAGE, data);
    }
    /**
     * @description error
     * @param {*} datas 
     */
    error(datas = {}) {
        if (!isObject(datas)) {
            throw new TypeError('datas type error');
        }
        this.report(Contants.REPORT_ERROR, getErrorData(datas));
    }

    /**
     * @description 处理页面结束
     * @param {String} pageId
     */
    handlePageChange() {
        if (this.handlePageChange._lock || this.silent) {
            return;
        }
        this.handlePageChange._lock = true;
        try {
            // 调用page end
            this.pageEnd(this.pageEventData.pageId);
            this.referrerUrl = this.currentUrl;
            this.currentUrl = document.URL;
        } catch (error) {
            // nothing
        }
        // 设置fromPageEventData
        this.fromPageEventData = deepCopy(this.pageEventData);
        // seat id
        this.fromPageEventData.seatId = this.tempSeatId;
        // 清空
        this.tempSeatId = "";
        setTimeout(() => {
            this.handlePageChange._lock = false;
        }, THROTTLE_TIMEOUT);
    }

    /**
     * @description 上报页面进入事件
     */
    enter() {
        const data = getPageEnterData(this.pageEventData);
        data.eventMap.eventId = "start";
        this.report(REPORT_CUSTOMER, data);
    }
    /**
     * @description 上报页面离开事件
     */
    leave(leaveType) {
        const data = getPageEnterData(this.pageEventData);
        data.eventMap.eventId = Contants.END;
        data.dataMap.end_type = leaveType || Contants.CLOSE;
        this.report(REPORT_CUSTOMER, data);
    }

    /**
     * @description 上报
     * @param {Object} data 
     */
    report(type, data) {
        if (!data) {
            return;
        }
        // tranform
        const transform = (value) => {
            this.transformData.forEach(fn => {
                value = fn(value) || value;
            });
            return value;
        }
        // report
        const report = (type, data) => {
            if (isArray(data)) {
                data.forEach(item => {
                    item = transform(item);
                    item.commonInfo = this.getCommonInfo();
                });
            } else {
                data = transform(data);
                data.commonInfo = this.getCommonInfo();
            }
            reportData(type, data, this.appKey, {
                debug: this.debug,
                isProd: this.isProd,
                reportUrl: this.reportUrl
            });
        }
        // 获取设备id
        if (!deviceId && this.shouldDeviceId) {
            getDeviceId()
                .then(id => {
                    deviceId = id;
                    this.setCommonInfo();
                    report(type, data);
                })
        } else {
            report(type, data);
        }
    }

    /**
     * @description intercept
     * @param {String} fnName 
     * @param {Function} cb 
     */
    intercept(fnName, cb) {
        if (fnName && "function" === typeof cb) {
            this.callBackMaps.set(fnName, cb);
        }
    }
    /**
     * @description intercept
     * @param {String} fnName 
     * @param {Function} cb 
     */
    on(fnName, cb) {
        if (fnName && "function" === typeof cb) {
            this.listenerMaps.set(fnName, cb);
        }
    }

    /**
     * @description emit
     * @param {String} fnName 
     */
    emit(fnName, target) {
        const fn = this.listenerMaps.get(fnName);
        // 如果是元素
        if (target instanceof Element) {
            const datas = getTargetExposeDatas(target);
            fn && fn(datas, target);
        } else {
            fn && fn(target);
        }
    }
    destroyExposure() {
        for (const expose of this.exposureList) {
            expose.destroy();
            expose = null;
        }
        this.targets.length = 0;
        this.exposureList.length = 0;
    }
    /**
     * @description 是否存在目标元素
     * @param {Element} target
     * @returns {Boolean}
     */
    isExistTarget(target) {
        if (!target) {
            return true;
        }
        for (const item of this.targets) {
            if (target === item) {
                return true;
            }
        }
        return false
    }

    /**
     * @description 查找父级曝光节点
     */
    findExposureNode(target) {
        const MAX = 100;
        let loop = 0;
        if (target instanceof Element) {
            while (true) {
                if (MAX < loop) {
                    return target;
                }
                loop++;
                const attr = target.getAttribute(this.exposeProp);
                if (attr === null) {
                    target = getParentNode(target);
                } else if (typeof attr === "string") {
                    return target;
                }
            }
        }
    }

    /**
     * @description 曝光
     * @param {Element} target 
     */
    expose(target) {
        try {
            // 如果已经存在
            if (this.isExistTarget(target)) {
                return;
            }
            const exposure = new Exposure({
                target,
                area: this.exposeArea / 100,
                time: this.exposeTime
            });
            if (this.exposeClick) {
                target.onclick = (event) => {
                    const target = this.findExposureNode(event.target || event.srcElement);
                    this.handleExposure(EVENT_CLICK, target);
                };
            }
            exposure.on(ON_START, (target) => {
                this.emit(ON_START, target);
            });
            exposure.on(ON_SHOW, (target) => {
                const time = this.exposeTime;
                const visible = true;
                this.emit(ON_SHOW, target);
                this.handleExposure(EVENT_EXPOSURE, target, visible, time);
            });
            exposure.on(ON_END, (target) => {
                const time = now() - exposure.startTime;
                const visible = false;
                this.emit(ON_END, target);
                this.handleExposure(EVENT_EXPOSURE, target, visible, time);
            });
            this.targets.push(target);
            this.exposureList.push(exposure);
        } catch (error) {
            // throw new Error(error);
            console.warn(error)
        }
    }

    /**
     * @description 手动处理曝光结束
     */
    exposureEnd() {
        for (const expose of this.exposureList) {
            expose.handleVisible(false);
        }
    }

    /**
     * @description 更新曝光元素
     */
    updateExposure(targetEl) {
        let doc = null;
        // 目标数组
        let targets = [];
        if (targetEl instanceof Element) {
            // 传入target
            doc = targetEl;
        } else if (this.parentTarget instanceof Element) {
            // 如果parentTarget是Element
            doc = this.parentTarget;
        } else {
            // 默认document
            doc = document;
        }
        targets = doc.querySelectorAll(`[${this.exposeProp}]`);
        this.parentTarget = doc;
        for (const target of targets) {
            this.expose(target)
        }
    }

    /**
     * @description 获取基本信息
     * @returns {Object}
     */
    getCommonInfo() {
        return this.commonInfo;
    }

    /**
     * @description 设置基本信息
     * @param {infos} 基本信息
     */
    setCommonInfo(infos = this.commonInfo) {
        let effectiveType = "";
        try {
            effectiveType = navigator.connection.effectiveType || "";
        } catch (error) {
            // nothing
        }
        this.commonInfo = {
            ...infos,
            appKey: this.appKey,
            network: infos.network || effectiveType,
            deviceId: infos.deviceId || deviceId,
            ip: infos.ip || "",
            browser: infos.browser || "",
            randomId: this.randomId, // 不允许改变
            system: infos.system || "", // 系统
            systemVersion: infos.systemVersion || "", // 系统版本
            sdkVersion: this.ver, // sdk ver
        }
        Object.freeze(this.commonInfo);
    }
}

window.BazReport = BazReport;