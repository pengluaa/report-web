import "./intersection-observer";
import { now } from "../utils/util";
import { ON_START, ON_SHOW, ON_END } from "../contants";

// contants
const START_RATIO = 1000;
const BASE = 10000;

/**
 * @description 曝光
 * @param {Element} target
 * @param {Number} area 曝光面积
 * @param {Number} time 曝光时间
 */
class Expose {
    constructor(props) {
        const { target, area, time } = props;
        if (!target) {
            throw new Error("targets is required")
        }
        if (!target instanceof Element) {
            throw new Error("targets must Element")
        }
        // 参数
        this.target = target;
        this.time = time;
        this.area = area;
        this.vArea = 0;
        // state
        this.isStart = false;
        this.isShow = false;
        this.isExposure = false;
        this.isEnd = false;
        this.startTime = 0;
        this.timer = null;
        this.callBackMaps = new Map();
        // observe
        this._observe();
    }
    /**
     * @description observe
     */
    _observe() {
        const { area, target } = this;
        const options = {
            threshold: [0]
        };
        if (area >= 0.1 && area <= 1) {
            this.vArea = area * BASE;
            options.threshold.push(area);
        }
        this.intersectionObserver = new IntersectionObserver(this.observerCallBack.bind(this), options)
        this.intersectionObserver.observe(target);
    }
    /**
     * @description 触发回调
     */
    observerCallBack([entry]) {
        const { isIntersecting, intersectionRatio } = entry;
        const ratio = intersectionRatio * BASE;
        // console.log("entries", entry, ratio, this.target.innerText);
        // 可见
        if (isIntersecting) {
            if (ratio < START_RATIO) {
                this.onStart();
            } else if (ratio < this.vArea) {
                this.onEnd()
            } else {
                this.onShow()
            }
        } else {
            this.onEnd();
        }
    }
    /**
     * @description 销毁
     */
    destroy() {
        this.intersectionObserver.disconnect();
        this.reset();
    }
    /**
     * @description 重置
     */
    reset() {
        this.isStart = false;
        this.isShow = false;
        this.isExposure = false;
        this.isEnd = false;
        this._startTime = 0;
        this.timer && clearTimeout(this.timer);
    }
    on(fnName, cb) {
        this.callBackMaps.set(fnName, cb);
    }
    /**
     * @description emit
     * @param {String} fnName 
     */
    emit(fnName) {
        const fn = this.callBackMaps.get(fnName);
        fn && fn(this.target);
    }
    /**
     * @description 元素曝光开始
     */
    onStart() {
        if (this.isStart) {
            return;
        }
        this.isStart = true;
        this.isEnd = false;
        this.startTime = now();
        if (!this.area) {
            this.handleExpose();
        }
        this.emit(ON_START);
    }
    /**
     * @description 元素曝光显示（this.area不为0情况）
     */
    onShow() {
        if (this.isShow) {
            return;
        }
        this.isShow = true;
        // 处理刷新情况
        if (!this.isStart) {
            this.onStart();
        }
        this.handleExpose();
    }

    /**
     * @description 曝光结束(t > this.time)
     */
    onEnd() {
        if (this.isStart) {
            this.emit(ON_END);
        }
        this.reset();
        this.isEnd = true;
    }

    /**
     * @description 处理曝光
     */
    handleExpose() {
        if (this.timer) {
            clearTimeout(this.timer);
        }
        this.timer = setTimeout(() => {
            if (!this.isEnd) {
                this.emit(ON_SHOW);
                this.isExposure = true;
            }
        }, this.time);
    }

    /**
     * @description 显示状态
     */
    handleVisible(visible = false) {
        if (this.isEnd) {
            return;
        }
        // 如果页面不可见，调用曝光end
        if (!visible) {
            if (this.isStart) {
                this.emit(ON_END);
            }
            return;
        }
        // 如果元素之前没有曝光不处理曝光
        if (!this.isExposure) {
            return
        }
        if (this.isStart) {
            this.isStart = false;
            this.onStart();
        }
        if (this.isShow) {
            this.isShow = false;
            this.onShow();
        }
    }
}

export default Expose;